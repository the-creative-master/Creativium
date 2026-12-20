import ipaddress
import socket
from urllib.parse import urljoin, urlparse

import httpx
from flask import Flask, jsonify, request
from flask_cors import CORS

app = Flask(__name__)
CORS(app, resources={r"/api/*": {"origins": "*"}})

MAX_BYTES = 2 * 1024 * 1024
TIMEOUT = httpx.Timeout(20.0, connect=8.0)
MAX_REDIRECTS = 8
USER_AGENT = "Creativium-Proxy/3.0"


def validate_url(url):
    """Accept only public HTTPS destinations on the standard TLS port."""
    if not isinstance(url, str) or not url or len(url) > 2048:
        raise ValueError("Invalid URL")

    parsed = urlparse(url)

    if parsed.scheme.lower() != "https":
        raise ValueError("HTTPS required")
    if not parsed.hostname:
        raise ValueError("Missing hostname")
    if parsed.username or parsed.password:
        raise ValueError("URL credentials are prohibited")
    if parsed.port not in (None, 443):
        raise ValueError("Custom ports are prohibited")

    hostname = parsed.hostname.encode("idna").decode("ascii").lower().rstrip(".")
    if hostname == "localhost" or hostname.endswith((".localhost", ".local")):
        raise ValueError("Local domains are blocked")

    try:
        addresses = socket.getaddrinfo(hostname, 443, type=socket.SOCK_STREAM)
    except socket.gaierror as error:
        raise ValueError("DNS resolution failed") from error

    if not addresses:
        raise ValueError("No addresses found")

    for address in addresses:
        ip = ipaddress.ip_address(address[4][0])
        if not ip.is_global:
            raise ValueError("Private or reserved IP addresses are blocked")

    return parsed.geturl()


@app.get("/api/health")
def health():
    return jsonify({
        "status": "online",
        "name": "Creativium HTTP/2 Proxy",
        "version": "3.0",
        "outbound_protocol": "HTTP/2 (required)"
    })


@app.post("/api/fetch")
def fetch():
    data = request.get_json(silent=True) or {}
    try:
        url = validate_url(data.get("url", ""))
        headers = {
            "User-Agent": USER_AGENT,
            "Accept": "text/html,text/plain,application/json,application/xml;q=0.9,*/*;q=0.5",
            "Accept-Encoding": "gzip, deflate, br"
        }

        with httpx.Client(
            http2=True,
            follow_redirects=False,
            timeout=TIMEOUT,
            trust_env=False
        ) as client:
            for redirect_count in range(MAX_REDIRECTS + 1):
                # Validate every hop, not just the original URL.
                url = validate_url(url)

                with client.stream("GET", url, headers=headers) as response:
                    if response.status_code in (301, 302, 303, 307, 308):
                        location = response.headers.get("location")
                        if not location:
                            return jsonify({"error": "Redirect response had no Location header."}), 502
                        if redirect_count == MAX_REDIRECTS:
                            return jsonify({"error": "Too many redirects."}), 502
                        url = urljoin(url, location)
                        continue

                    protocol = response.http_version
                    if protocol != "HTTP/2":
                        return jsonify({
                            "error": "The destination did not negotiate HTTP/2.",
                            "negotiated_protocol": protocol
                        }), 502

                    response.raise_for_status()

                    content_type = response.headers.get(
                        "content-type", ""
                    ).split(";")[0].strip().lower()

                    allowed = {
                        "text/html", "text/plain", "application/json",
                        "application/xml", "text/xml"
                    }
                    if content_type not in allowed:
                        return jsonify({
                            "error": "Unsupported content type.",
                            "content_type": content_type
                        }), 415

                    chunks = []
                    total = 0
                    for chunk in response.iter_bytes():
                        if not chunk:
                            continue
                        total += len(chunk)
                        if total > MAX_BYTES:
                            return jsonify({"error": "Response too large."}), 413
                        chunks.append(chunk)

                    encoding = response.encoding or "utf-8"
                    status_code = response.status_code
                    final_url = str(response.url)
                    break
            else:
                return jsonify({"error": "Too many redirects."}), 502

        body = b"".join(chunks).decode(encoding, errors="replace")
        return jsonify({
            "url": final_url,
            "status": status_code,
            "content_type": content_type,
            "size": total,
            "http_version": protocol,
            "content": body
        })

    except ValueError as error:
        return jsonify({"error": str(error)}), 400
    except httpx.HTTPStatusError as error:
        return jsonify({
            "error": "Destination returned HTTP " + str(error.response.status_code) + ".",
            "http_status": error.response.status_code,
            "http_version": error.response.http_version
        }), 502
    except httpx.HTTPError:
        app.logger.exception("Upstream HTTP/2 request failed")
        return jsonify({"error": "Unable to complete the upstream HTTP/2 request."}), 502
    except Exception:
        app.logger.exception("Proxy error")
        return jsonify({"error": "Internal server error."}), 500


if __name__ == "__main__":
    # For production, terminate TLS and serve HTTP/2 at the reverse proxy.
    app.run(host="0.0.0.0", port=8080, threaded=True)
