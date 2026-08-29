#!/usr/bin/env python3
"""
NetResolve AI - Deterministic Network Rule Checker

This checker deliberately does NOT perform AI diagnosis.
It performs deterministic checks that can support the AI and human reviewer.

Supported checks:
1. Duplicate IP addresses
2. Wrong subnet mask
3. Gateway mismatch
4. Administratively-down interfaces
5. Missing VLANs
6. Missing routes

Input:
    JSON file containing hosts, interfaces, vlans, and routes.

Usage:
    python netsage_checker.py sample_input.json
"""

import ipaddress
import json
import sys
from collections import defaultdict
from pathlib import Path


def network_from_host(ip, mask):
    try:
        return ipaddress.ip_interface(f"{ip}/{mask}").network
    except ValueError:
        return None


def check_duplicate_ips(hosts):
    findings = []
    seen = defaultdict(list)

    for host in hosts:
        ip = host.get("ip")
        name = host.get("name", "unknown-host")
        if ip:
            seen[ip].append(name)

    for ip, names in seen.items():
        if len(names) > 1:
            findings.append({
                "rule": "DUPLICATE_IP",
                "severity": "HIGH",
                "status": "ERROR",
                "message": f"Duplicate IP {ip} assigned to: {', '.join(names)}",
                "evidence": {"ip": ip, "hosts": names}
            })

    return findings


def check_masks(hosts):
    findings = []

    for host in hosts:
        name = host.get("name", "unknown-host")
        ip = host.get("ip")
        mask = host.get("mask")
        expected_mask = host.get("expected_mask")

        if not ip or not mask:
            continue

        try:
            ipaddress.ip_interface(f"{ip}/{mask}")
        except ValueError:
            findings.append({
                "rule": "INVALID_ADDRESSING",
                "severity": "HIGH",
                "status": "ERROR",
                "message": f"{name} has invalid IP/mask combination.",
                "evidence": {"ip": ip, "mask": mask}
            })
            continue

        if expected_mask and mask != expected_mask:
            findings.append({
                "rule": "WRONG_SUBNET_MASK",
                "severity": "MEDIUM",
                "status": "WARNING",
                "message": f"{name} uses {mask}; expected {expected_mask}.",
                "evidence": {
                    "host": name,
                    "ip": ip,
                    "actual_mask": mask,
                    "expected_mask": expected_mask
                }
            })

    return findings


def check_gateways(hosts):
    findings = []

    for host in hosts:
        name = host.get("name", "unknown-host")
        ip = host.get("ip")
        mask = host.get("mask")
        gateway = host.get("gateway")

        if not ip or not mask or not gateway:
            continue

        network = network_from_host(ip, mask)

        try:
            gateway_ip = ipaddress.ip_address(gateway)
        except ValueError:
            findings.append({
                "rule": "INVALID_GATEWAY",
                "severity": "HIGH",
                "status": "ERROR",
                "message": f"{name} has an invalid gateway address.",
                "evidence": {"gateway": gateway}
            })
            continue

        if network and gateway_ip not in network:
            findings.append({
                "rule": "GATEWAY_MISMATCH",
                "severity": "HIGH",
                "status": "ERROR",
                "message": f"{name} gateway {gateway} is outside host network {network}.",
                "evidence": {
                    "host": name,
                    "ip": ip,
                    "mask": mask,
                    "network": str(network),
                    "gateway": gateway
                }
            })

    return findings


def check_interfaces(interfaces):
    findings = []

    for interface in interfaces:
        name = interface.get("name", "unknown-interface")
        status = str(interface.get("status", "")).lower()
        protocol = str(interface.get("protocol", "")).lower()

        if status == "administratively down":
            findings.append({
                "rule": "INTERFACE_ADMIN_DOWN",
                "severity": "HIGH",
                "status": "ERROR",
                "message": f"{name} is administratively down.",
                "evidence": {
                    "interface": name,
                    "status": interface.get("status"),
                    "protocol": interface.get("protocol")
                }
            })
        elif status == "down" and protocol == "down":
            findings.append({
                "rule": "INTERFACE_DOWN",
                "severity": "MEDIUM",
                "status": "WARNING",
                "message": f"{name} is down/down.",
                "evidence": {
                    "interface": name,
                    "status": interface.get("status"),
                    "protocol": interface.get("protocol")
                }
            })

    return findings


def check_vlans(config):
    findings = []
    existing = {int(v) for v in config.get("vlans", [])}

    for required in config.get("required_vlans", []):
        vlan_id = int(required)
        if vlan_id not in existing:
            findings.append({
                "rule": "MISSING_VLAN",
                "severity": "HIGH",
                "status": "ERROR",
                "message": f"Required VLAN {vlan_id} is missing.",
                "evidence": {
                    "required_vlan": vlan_id,
                    "configured_vlans": sorted(existing)
                }
            })

    return findings

def check_trunk_vlans(config):
    findings = []

    for trunk in config.get("trunks", []):
        device = trunk.get("device", "unknown-device")
        interface = trunk.get("interface", "unknown-interface")

        allowed = {int(v) for v in trunk.get("allowed_vlans", [])}
        required = {int(v) for v in trunk.get("required_vlans", [])}

        missing = sorted(required - allowed)

        for vlan_id in missing:
            findings.append({
                "rule": "TRUNK_VLAN_MISSING",
                "severity": "HIGH",
                "status": "ERROR",
                "message": (
                    f"{device} {interface} is missing required "
                    f"VLAN {vlan_id} on its trunk."
                ),
                "evidence": {
                    "device": device,
                    "interface": interface,
                    "missing_vlan": vlan_id,
                    "allowed_vlans": sorted(allowed),
                    "required_vlans": sorted(required)
                }
            })

    return findings
def check_routes(config):
    findings = []

    configured = set()
    for route in config.get("routes", []):
        destination = route.get("destination")
        next_hop = route.get("next_hop")
        if destination:
            configured.add((destination, next_hop))

    for required in config.get("required_routes", []):
        destination = required.get("destination")
        next_hop = required.get("next_hop")
        if (destination, next_hop) not in configured:
            findings.append({
                "rule": "MISSING_ROUTE",
                "severity": "HIGH",
                "status": "ERROR",
                "message": f"Required route {destination} via {next_hop} is missing.",
                "evidence": {
                    "required_destination": destination,
                    "required_next_hop": next_hop
                }
            })

    return findings

def check_acls(config):
    findings = []

    for acl in config.get("acls", []):
        acl_name = acl.get("name", "unknown-acl")
        source = acl.get("source")
        source_wildcard = acl.get("source_wildcard")
        destination = acl.get("destination")
        destination_wildcard = acl.get("destination_wildcard")
        action = str(acl.get("action", "")).lower()

        required_action = str(acl.get("required_action", "")).lower()

        if (
            source
            and source_wildcard
            and destination
            and destination_wildcard
            and action != required_action
        ):
            findings.append({
                "rule": "ACL_POLICY_MISMATCH",
                "severity": "HIGH",
                "status": "ERROR",
                "message": (
                    f"ACL {acl_name} has action '{action}' for "
                    f"{source} {source_wildcard} -> "
                    f"{destination} {destination_wildcard}; "
                    f"required action is '{required_action}'."
                ),
                "evidence": {
                    "acl": acl_name,
                    "source": source,
                    "source_wildcard": source_wildcard,
                    "destination": destination,
                    "destination_wildcard": destination_wildcard,
                    "actual_action": action,
                    "required_action": required_action
                }
            })

    return findings
def run_checker(data):
    findings = []
    findings.extend(check_duplicate_ips(data.get("hosts", [])))
    findings.extend(check_masks(data.get("hosts", [])))
    findings.extend(check_gateways(data.get("hosts", [])))
    findings.extend(check_interfaces(data.get("interfaces", [])))
    findings.extend(check_vlans(data))
    findings.extend(check_trunk_vlans(data))
    findings.extend(check_acls(data))
    findings.extend(check_routes(data))

    return {
        "tool": "NetResolve AI Deterministic Rule Checker",
        "finding_count": len(findings),
        "findings": findings
    }


def main():
    if len(sys.argv) != 2:
        print("Usage: python netsage_checker.py <input.json>")
        sys.exit(2)

    input_path = Path(sys.argv[1])

    try:
        data = json.loads(input_path.read_text(encoding="utf-8"))
    except Exception as exc:
        print(f"ERROR: Could not read JSON input: {exc}")
        sys.exit(1)

    result = run_checker(data)
    print(json.dumps(result, indent=2))


if __name__ == "__main__":
    main()

