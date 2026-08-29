# NetResolve AI

## Evidence-Based Network Diagnosis and Responsible AI Validation System

NetResolve AI is an evidence-based network troubleshooting system designed to diagnose network connectivity and configuration faults using structured network evidence.

The system combines:

- Deterministic rule-based network checking
- AI-assisted diagnosis
- Evidence-based reasoning
- Recommended remediation
- Post-remediation verification
- Human review and approval
- Responsible-AI audit logging
- Case lifecycle tracking

The goal is to ensure that AI-generated network diagnoses are not accepted blindly. Every diagnosis is supported by observed evidence, checked against deterministic rules, verified after remediation, and reviewed by a human before a case is closed.

---

# 1. Project Objective

NetResolve AI is designed to help diagnose network configuration problems while maintaining an auditable and responsible AI workflow.

The system answers questions such as:

- What is the most likely root cause?
- Which device and interface are affected?
- What evidence supports the diagnosis?
- What configuration change is required?
- What should be tested after remediation?
- Was the remediation successful?
- Was the AI diagnosis accepted or corrected by a human reviewer?

The system does not rely only on AI output.

Instead, it follows an evidence-first workflow:

Evidence
   |
   v
Deterministic Rule Checker
   |
   v
AI Diagnosis
   |
   v
Recommended Remediation
   |
   v
Post-Remediation Verification
   |
   v
Human Review
   |
   v
Case Closed
   |
   v
Responsible-AI Audit Log

---

# 2. System Workflow

## Step 1 - Network Evidence Collection

Network evidence is collected from simulated network devices and hosts.

Examples of evidence include:

- Host IP address
- Subnet mask
- Default gateway
- Intended VLAN
- Interface configuration
- VLAN information
- Trunk configuration
- Allowed VLANs
- Routing table
- ACL configuration
- NAT translations
- Ping/connectivity tests
- Packet loss
- Pre-fault configuration
- Fault configuration

The evidence is stored in structured JSON files.

Example:

    AI_Results/
    ├── NET-017_evidence.json
    ├── NET-018_evidence.json
    └── NET-022_evidence.json

---

# 3. Deterministic Rule Checker

The deterministic checker provides an independent validation layer.

It does not use AI reasoning.

Instead, it evaluates structured network evidence against predefined rules.

The checker is implemented in:

    Python_Checker/netsage_checker.py

The checker produces deterministic findings such as:

- MISSING_ROUTE
- TRUNK_VLAN_MISSING
- ACL_POLICY_MISMATCH

Each finding can contain:

- Rule
- Severity
- Device
- Interface
- Expected configuration
- Observed configuration
- Explanation

Example command:

    cd Python_Checker
    python netsage_checker.py NET-022_checker_input.json

Example successful output:

    {
      "tool": "NetResolve AI Deterministic Rule Checker",
      "finding_count": 0,
      "findings": []
    }

A zero-finding result indicates that the supplied corrected configuration satisfies the implemented deterministic checks.

---

# 4. AI Diagnosis

After evidence is collected and deterministic checks are performed, the evidence is provided to the AI diagnosis workflow.

AI diagnosis is evidence-based.

The AI is instructed to:

1. Identify the most likely root cause.
2. List the evidence supporting the diagnosis.
3. Explain the impact.
4. Identify the affected device/interface.
5. Recommend the minimum configuration change.
6. Specify verification steps.
7. State confidence.
8. Distinguish observed facts from diagnosis.
9. Avoid inventing unsupported evidence.

AI diagnosis files are stored in:

    AI_Results/

Example:

    AI_Results/
    ├── NET-017_diagnosis.json
    ├── NET-018_ai_diagnosis.json
    └── NET-022_ai_diagnosis.json

The diagnosis structure contains fields such as:

    case_id
    diagnosis
    root_cause
    evidence
    impact
    affected_interface
    recommended_fix
    configuration_change
    verification
    confidence
    diagnosis_method
    human_review_status
    verification_status

---

# 5. Evidence-Based Diagnosis Principles

NetResolve AI follows several important principles.

## Observed Facts vs Diagnosis

Observed facts are statements directly supported by the provided evidence.

Diagnosis is the conclusion derived from those facts.

For example:

Observed fact:

    VLAN 30 is missing from the SW2-USERS GigabitEthernet0/1
    allowed VLAN list.

Diagnosis:

    VLAN 30 cannot traverse that trunk, causing the VLAN 30
    connectivity failure.

The system should not present assumptions as observed facts.

---

# 6. Remediation

The AI diagnosis provides the minimum required configuration change.

The remediation should:

- Address the identified root cause.
- Avoid unnecessary configuration changes.
- Preserve existing required configuration.
- Be specific about the device/interface.
- Be verifiable.

Example:

    switchport trunk allowed vlan add 30

For ACL remediation:

    access-list 102 deny ip 10.10.40.0 0.0.0.255 10.10.50.0 0.0.0.255
    access-list 102 permit ip 10.10.40.0 0.0.0.255 any
    interface GigabitEthernet0/1.40
    ip access-group 102 in

---

# 7. Post-Remediation Verification

A diagnosis is not considered complete simply because a configuration command was recommended.

The system verifies the result after remediation.

Verification may include:

- show interfaces trunk
- show ip access-lists
- show running-config
- show ip route
- ping tests
- NAT translation checks
- Deterministic rule checker

Verification should demonstrate that:

1. The intended configuration is present.
2. The original connectivity/policy problem is resolved.
3. Required existing configuration remains intact.
4. The deterministic checker produces the expected result.

---

# 8. Human Review

Human review is an important control in the NetResolve AI workflow.

AI diagnoses are reviewed before a case is considered closed.

Human reviewers can:

- Accept the AI diagnosis.
- Provide a correction.
- Confirm the evidence.
- Confirm remediation.
- Confirm post-remediation verification.
- Close the case.

Human review files are stored in:

    Human_Reviews/

Example:

    Human_Reviews/
    ├── NET-017_human_review.json
    ├── NET-018_human_review.json
    ├── NET-022_human_review.json
    └── responsible_ai_log.csv

The review structure includes fields such as:

    case_id
    review_decision
    reviewer
    review_basis
    human_correction
    remediation
    post_remediation_verification
    verification_status
    final_status

---

# 9. Responsible-AI Audit Log

NetResolve AI maintains a Responsible-AI audit log to provide traceability.

The audit log records:

    case_id
    review_decision
    ai_diagnosis
    human_correction
    evidence_basis
    verification_result
    reviewer_id
    record_type

Example record types:

    Genuine review

The audit log makes it possible to determine:

- What the AI diagnosed.
- Why the diagnosis was accepted.
- Whether a human correction was required.
- What evidence supported the decision.
- What verification was performed.
- Who reviewed the case.
- Whether the record represents a genuine human review.

The current audit log contains reviewed cases:

    NET-017
    NET-018
    NET-022

All three are recorded as:

    review_decision: Accepted
    reviewer_id: HUMAN-REVIEWER
    record_type: Genuine review

---

# 10. Validated Cases

## NET-017 - Missing Default Route

### Reported Problem

PC-ADMIN could reach its gateway but could not reach the external network.

### Root Cause

R2-CORE was missing its default route toward R1-EDGE.

The required next hop was:

    10.255.1.1

### Deterministic Finding

    Rule: MISSING_ROUTE

### Evidence

R2-CORE routing information showed no gateway of last resort and no default route.

PC-ADMIN could reach its gateway but could not reach:

    198.51.100.10

### Remediation

A default route was added toward R1-EDGE:

    ip route 0.0.0.0 0.0.0.0 10.255.1.1

### Verification

R2-CORE subsequently reported:

    Gateway of last resort is 10.255.1.1

and:

    S* 0.0.0.0/0 [1/0] via 10.255.1.1

PC-ADMIN successfully reached:

    198.51.100.10

with:

    0% packet loss

R1-EDGE also showed active NAT translations.

### Human Review

    ACCEPTED

### Final Status

    VERIFIED / CLOSED

---

# 11. NET-018 - Missing VLAN 30 on Trunk

## Reported Problem

PC-STUDENT could not reach its VLAN 30 default gateway:

    10.10.30.1

### Host Configuration

    Host: PC-STUDENT
    IP: 10.10.30.100
    Mask: 255.255.255.0
    Gateway: 10.10.30.1
    Intended VLAN: 30

### Root Cause

VLAN 30 was missing from the allowed VLAN list on:

    Device: SW2-USERS
    Interface: GigabitEthernet0/1

### Pre-Fault State

The trunk allowed:

    10,20,30,40,50,60,99

### Fault State

The trunk allowed:

    10,20,40,50,60,99

VLAN 30 was missing.

### Peer Evidence

SW1-DIST trunks continued to allow VLAN 30.

### Connectivity Evidence

PC-STUDENT:

    Destination: 10.10.30.1
    Result: FAIL
    Packet loss: 100%

### Deterministic Finding

    Rule: TRUNK_VLAN_MISSING
    Severity: HIGH

### Impact

VLAN 30 traffic could not cross the affected SW2-USERS trunk toward the distribution network.

This prevented PC-STUDENT from reaching its VLAN 30 default gateway.

### Remediation

Minimum configuration change:

    interface GigabitEthernet0/1
    switchport trunk allowed vlan add 30

This adds VLAN 30 without removing the other required VLANs.

### Verification

Verify the trunk:

    show interfaces trunk

Confirm VLAN 30 is allowed on GigabitEthernet0/1.

Then test from PC-STUDENT:

    ping 10.10.30.1

Also verify that the other required VLANs remain allowed.

### Verification Result

Allowed VLANs after remediation:

    10,20,30,40,50,60,99

PC-STUDENT reached:

    10.10.30.1

with:

    0% packet loss

### Human Review

    ACCEPTED

### Final Status

    VERIFIED / CLOSED

---

# 12. NET-022 - Missing Guest Isolation ACL

## Reported Problem

PC-GUEST could reach internal servers even though guest isolation was required.

### Host Configuration

    Host: PC-GUEST
    IP: 10.10.40.100
    Mask: 255.255.255.0
    Gateway: 10.10.40.1
    Intended VLAN: 40

### Root Cause

The intended guest-isolation policy for VLAN 40 to VLAN 50 traffic was missing before remediation.

R2-CORE GigabitEthernet0/1.40 originally had no ACL and no deny rule for VLAN 40 to VLAN 50 traffic.

### Affected Interface

    Device: R2-CORE
    Interface: GigabitEthernet0/1.40
    ACL: 102
    Direction: inbound

### Required Policy

Traffic from:

    10.10.40.0/24

to:

    10.10.50.0/24

must be denied.

Remaining traffic from VLAN 40 must remain permitted.

### Corrected ACL

    10 deny ip 10.10.40.0 0.0.0.255 10.10.50.0 0.0.0.255
    20 permit ip 10.10.40.0 0.0.0.255 any

The ACL is applied inbound:

    ip access-group 102 in

### Impact

Without the deny rule, VLAN 40 guest traffic could reach the VLAN 50 server network, violating the intended guest-isolation policy.

The corrected ACL blocks VLAN 40 traffic destined for VLAN 50 while permitting remaining VLAN 40 traffic.

### Verification

Gateway test:

    PC-GUEST -> 10.10.40.1
    Result: PASS
    Packet loss: 0%

Guest-to-server test:

    PC-GUEST -> 10.10.50.30
    Result: BLOCKED
    Packet loss: 100%

ACL verification:

    show ip access-lists

Running configuration verification:

    show running-config

Deterministic checker:

    finding_count: 0
    findings: []

### Human Review

    ACCEPTED

### Final Status

    VERIFIED / CLOSED

---

# 13. Case Validation Summary

| Case | Fault | Deterministic Rule | Severity | Remediation | Verification | Human Review | Status |
|------|------|--------------------|----------|-------------|--------------|--------------|--------|
| NET-017 | Missing default route | MISSING_ROUTE | HIGH | Add default route via 10.255.1.1 | External connectivity restored | ACCEPTED | CLOSED |
| NET-018 | VLAN 30 missing from trunk | TRUNK_VLAN_MISSING | HIGH | Add VLAN 30 to SW2-USERS trunk | PC-STUDENT reaches gateway | ACCEPTED | CLOSED |
| NET-022 | Missing VLAN 40 to VLAN 50 isolation | ACL_POLICY_MISMATCH | HIGH | Apply ACL 102 inbound | Guest-to-server traffic blocked | ACCEPTED | CLOSED |

---

# 14. Project Structure

    NetResolve AI/
    |
    ├── AI_Prompts/
    │   ├── diagnose_prompt.md
    │   ├── evidence_extraction_prompt.md
    │   ├── human_review_prompt.md
    │   └── NET-018_diagnosis_prompt.txt
    |
    ├── AI_Results/
    │   ├── NET-017_diagnosis.json
    │   ├── NET-017_evidence.json
    │   ├── NET-017_verification.json
    │   ├── NET-018_ai_diagnosis.json
    │   ├── NET-018_evidence.json
    │   ├── NET-022_ai_diagnosis.json
    │   ├── NET-022_evidence.json
    │   └── NET-022_verification.json
    |
    ├── Dataset/
    │   └── Network case datasets
    |
    ├── Documentation/
    │   └── README.md
    |
    ├── Human_Reviews/
    │   ├── NET-017_human_review.json
    │   ├── NET-017_human_review_verified.json
    │   ├── NET-018_human_review.json
    │   ├── NET-022_human_review.json
    │   └── responsible_ai_log.csv
    |
    ├── Packet_Tracer/
    │   └── Network simulation files and evidence
    |
    ├── Python_Checker/
    │   ├── netsage_checker.py
    │   └── checker input/output files
    |
    └── Dashboard/
        └── Dashboard components

---

# 15. Important Data Fields

## Evidence Fields

Network evidence may contain:

    case_id
    reported_symptom
    devices_observed
    host_configuration
    pre_fault_evidence
    fault_evidence
    peer_trunk_evidence
    connectivity_tests
    acl_verification
    rule_checker_target
    deterministic_checker_result
    observed_facts
    missing_evidence
    conflicts

These fields ensure that the diagnosis has a traceable evidence source.

---

# 16. AI Diagnosis Fields

Each AI diagnosis contains:

    case_id

    diagnosis:
        root_cause
        evidence
        impact
        affected_interface
        recommended_fix
        configuration_change
        verification
        confidence

    diagnosis_method
    human_review_status
    verification_status

The confidence object contains:

    level
    reason

Confidence levels used by the system include:

    High
    Medium
    Low

The confidence level should be justified using the available evidence.

---

# 17. Human Review Fields

Human review records contain:

    case_id
    review_decision
    reviewer
    review_basis
    human_correction
    remediation
    post_remediation_verification
    verification_status
    final_status

A human correction is recorded when the reviewer changes or rejects an AI diagnosis.

For the currently validated cases:

    human_correction: null

because the AI diagnoses were accepted.

---

# 18. Responsible-AI Fields

The Responsible-AI audit log contains:

    case_id
    review_decision
    ai_diagnosis
    human_correction
    evidence_basis
    verification_result
    reviewer_id
    record_type

This provides an auditable connection between:

    AI Diagnosis
          |
          v
    Evidence
          |
          v
    Human Review
          |
          v
    Verification
          |
          v
    Final Decision

---

# 19. Responsible AI Principles

NetResolve AI follows these principles:

## Evidence Grounding

The AI should only make claims supported by the supplied evidence.

## No Unsupported Claims

The system must not invent:

- Packet captures
- Device configurations
- Network paths
- Connectivity results
- Faults not present in the evidence
- Verification results that were not performed

## Human Oversight

AI output is reviewed by a human before the case is considered closed.

## Deterministic Validation

AI reasoning is supported by an independent deterministic rule checker.

## Traceability

Each case maintains evidence, diagnosis, remediation, verification, and review information.

## Minimal Remediation

The recommended fix should address the identified fault without unnecessary configuration changes.

## Verification

A remediation must be tested before the case is marked verified.

---

# 20. Case Lifecycle

Every case follows a controlled lifecycle:

    Evidence Collected
          |
          v
    Fault Identified
          |
          v
    Deterministic Check
          |
          v
    AI Diagnosis
          |
          v
    Recommended Remediation
          |
          v
    Configuration Change
          |
          v
    Post-Remediation Verification
          |
          v
    Human Review
          |
          v
    VERIFIED
          |
          v
    CLOSED

A case should not be considered closed solely because an AI diagnosis exists.

---

# 21. Validation Status

Current validated cases:

    NET-017 - VERIFIED / CLOSED
    NET-018 - VERIFIED / CLOSED
    NET-022 - VERIFIED / CLOSED

All three cases have:

    AI diagnosis
    Deterministic rule validation
    Remediation
    Post-remediation verification
    Human review
    Responsible-AI audit record

Human review decision:

    ACCEPTED

Record type:

    Genuine review

---

# 22. Example Commands

## Run Deterministic Checker

From the Python checker directory:

    cd Python_Checker

Example:

    python netsage_checker.py NET-022_checker_input.json

---

## View AI Diagnosis

From the project root:

    type .\AI_Results\NET-022_ai_diagnosis.json

---

## View Evidence

    type .\AI_Results\NET-022_evidence.json

---

## View Verification

    type .\AI_Results\NET-022_verification.json

---

## View Human Review

    type .\Human_Reviews\NET-022_human_review.json

---

## View Responsible-AI Audit Log

    Import-Csv .\Human_Reviews\responsible_ai_log.csv | Format-List

To display a compact summary:

    Import-Csv .\Human_Reviews\responsible_ai_log.csv |
    Select-Object case_id,review_decision,reviewer_id,record_type

---

# 23. Example Deterministic Checker Result

A corrected configuration should produce:

    {
      "tool": "NetResolve AI Deterministic Rule Checker",
      "finding_count": 0,
      "findings": []
    }

This indicates that no findings were produced by the implemented deterministic rules for the supplied corrected input.

---

# 24. Limitations

NetResolve AI diagnoses are limited by the quality and completeness of the available evidence.

If evidence is missing, the system should explicitly report the missing evidence rather than inventing information.

For example, NET-022 explicitly records:

    No packet capture is available.

and:

    The original faulty ACL configuration was not captured
    before the corrective ACL was applied.

Therefore, conclusions should remain limited to what the available evidence supports.

---

# 25. Final Validation Model

NetResolve AI uses the following validation model:

    OBSERVE
       |
       v
    CHECK
       |
       v
    DIAGNOSE
       |
       v
    REMEDIATE
       |
       v
    VERIFY
       |
       v
    REVIEW
       |
       v
    AUDIT
       |
       v
    CLOSE

This architecture combines deterministic network validation with AI-assisted reasoning and human oversight.

The result is an auditable workflow where network diagnoses can be traced from the original evidence through remediation, verification, and final human approval.

---

# 26. Current Project Outcome

NetResolve AI has demonstrated the complete evidence-to-verification workflow across three validated network cases:

### NET-017

Missing default route diagnosed and corrected.

Result:

    VERIFIED / CLOSED

### NET-018

Missing VLAN 30 on SW2-USERS GigabitEthernet0/1 diagnosed and corrected.

Result:

    VERIFIED / CLOSED

### NET-022

Missing VLAN 40 to VLAN 50 guest-isolation policy diagnosed and corrected using ACL 102.

Result:

    VERIFIED / CLOSED

All validated cases were accepted during human review and recorded in the Responsible-AI audit log.

---

# 27. Conclusion

NetResolve AI demonstrates an evidence-first approach to AI-assisted network troubleshooting.

Instead of treating AI output as the final answer, the system creates a complete chain of accountability:

    Network Evidence
          |
          v
    Deterministic Detection
          |
          v
    AI Diagnosis
          |
          v
    Recommended Fix
          |
          v
    Technical Verification
          |
          v
    Human Approval
          |
          v
    Responsible-AI Audit
          |
          v
    Case Closure

This approach improves transparency, reduces unsupported AI conclusions, and provides a repeatable method for validating network troubleshooting decisions.
