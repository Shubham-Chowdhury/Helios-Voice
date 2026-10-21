"""SSRF Protection and Domain Authenticity Validator."""

import ipaddress
import socket
from urllib.parse import urlparse

from app.core.errors import SSRFBlockedException

BLOCKED_IP_NETWORKS = [
    ipaddress.ip_network("0.0.0.0/8"),
    ipaddress.ip_network("10.0.0.0/8"),
    ipaddress.ip_network("100.64.0.0/10"),
    ipaddress.ip_network("127.0.0.0/8"),
    ipaddress.ip_network("169.254.0.0/16"),
    ipaddress.ip_network("172.16.0.0/12"),
    ipaddress.ip_network("192.0.0.0/24"),
    ipaddress.ip_network("192.0.2.0/24"),
    ipaddress.ip_network("192.88.99.0/24"),
    ipaddress.ip_network("192.168.0.0/16"),
    ipaddress.ip_network("198.18.0.0/15"),
    ipaddress.ip_network("198.51.100.0/24"),
    ipaddress.ip_network("203.0.113.0/24"),
    ipaddress.ip_network("224.0.0.0/4"),
    ipaddress.ip_network("240.0.0.0/4"),
    ipaddress.ip_network("255.255.255.255/32"),
    # IPv6
    ipaddress.ip_network("::/128"),
    ipaddress.ip_network("::1/128"),
    ipaddress.ip_network("::ffff:0:0/96"),  # IPv4-mapped IPv6
    ipaddress.ip_network("64:ff9b::/96"),
    ipaddress.ip_network("100::/64"),
    ipaddress.ip_network("2001:db8::/32"),
    ipaddress.ip_network("fc00::/7"),  # Unique local
    ipaddress.ip_network("fe80::/10"), # Link-local
    ipaddress.ip_network("ff00::/8"),  # Multicast
]

OFFICIAL_GOV_SUFFIXES = (
    ".gov.in",
    ".nic.in",
    "india.gov.in",
    "mygov.in",
    "myscheme.gov.in",
)


def is_ip_blocked(ip: ipaddress.IPv4Address | ipaddress.IPv6Address) -> bool:
    """Check if IP falls into any private, loopback, or reserved subnet."""
    if ip.is_private or ip.is_loopback or ip.is_link_local or ip.is_reserved or ip.is_multicast:
        return True

    # Check against explicitly blocked subnets
    for net in BLOCKED_IP_NETWORKS:
        if ip in net:
            return True

    # Check for IPv4-mapped IPv6 pointing to private IPv4
    return bool(isinstance(ip, ipaddress.IPv6Address) and ip.ipv4_mapped and is_ip_blocked(ip.ipv4_mapped))


def validate_url_security(url_str: str) -> str:
    """Validate URL format, scheme, host resolution, and IP range to prevent SSRF.
    
    Raises SSRFBlockedException on violation.
    """
    try:
        parsed = urlparse(url_str.strip())
    except Exception as e:
        raise SSRFBlockedException(f"Invalid URL syntax: {e}") from e

    if parsed.scheme.lower() not in ("http", "https"):
        raise SSRFBlockedException(f"Forbidden URL scheme '{parsed.scheme}'. Only HTTP and HTTPS are permitted.")

    hostname = parsed.hostname
    if not hostname:
        raise SSRFBlockedException("URL must contain a valid domain hostname.")

    # Check if host is direct IP literal
    try:
        ip = ipaddress.ip_address(hostname)
        if is_ip_blocked(ip):
            raise SSRFBlockedException(f"Direct IP access to private/reserved address '{hostname}' is blocked.")
    except ValueError:
        # Hostname is a domain name — resolve DNS to verify all targets
        try:
            addr_info = socket.getaddrinfo(hostname, None)
            for family, _, _, _, sockaddr in addr_info:
                ip_str = sockaddr[0]
                resolved_ip = ipaddress.ip_address(ip_str)
                if is_ip_blocked(resolved_ip):
                    raise SSRFBlockedException(
                        f"Domain '{hostname}' resolves to restricted internal IP '{ip_str}'."
                    )
        except socket.gaierror:
            # Domain could not be resolved — safe to proceed to evaluation as unresolvable
            pass

    return url_str


def is_official_gov_domain(domain_or_url: str) -> bool:
    """Check if domain strictly matches an official Indian government domain."""
    try:
        if "://" in domain_or_url:
            parsed = urlparse(domain_or_url)
            host = parsed.hostname or ""
        else:
            host = domain_or_url.split("/")[0].strip().lower()

        host = host.lower()
        if host.endswith(OFFICIAL_GOV_SUFFIXES):
            return True
        for suffix in OFFICIAL_GOV_SUFFIXES:
            if host == suffix or host.endswith(suffix):
                return True
        return False
    except (ValueError, TypeError, AttributeError):
        return False
