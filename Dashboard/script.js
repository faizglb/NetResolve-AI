// ============================================================
// NetResolve AI Dashboard
// Interactive validated network diagnosis dashboard
// ============================================================

const cases = [
    {
        id: "NET-017",
        status: "CLOSED",
        title: "Missing Default Route",
        rule: "MISSING_ROUTE",
        severity: "HIGH",
        device: "R2-CORE",
        interface: "Routing Table",
        review: "ACCEPTED",
        verification: "PASSED",
        finalStatus: "CLOSED",

        diagnosis:
            "R2-CORE was missing its default route toward R1-EDGE at 10.255.1.1.",

        evidence: [
            "R2-CORE initially had no gateway of last resort and no 0.0.0.0/0 route.",
            "The deterministic checker reported MISSING_ROUTE with HIGH severity.",
            "PC-ADMIN could reach its gateway but could not reach the external destination.",
            "After adding the default route, PC-ADMIN reached 198.51.100.10 with 0% packet loss.",
            "R1-EDGE showed active NAT translations for the PC-ADMIN traffic."
        ],

        fix:
            "ip route 0.0.0.0 0.0.0.0 10.255.1.1",

        verificationSteps: [
            "R2-CORE show ip route confirmed gateway of last resort 10.255.1.1.",
            "R2-CORE contained S* 0.0.0.0/0 via 10.255.1.1.",
            "R2-CORE successfully reached 10.255.1.1.",
            "PC-ADMIN reached 198.51.100.10 with 0% packet loss.",
            "R1-EDGE showed active ICMP NAT translations."
        ]
    },

    {
        id: "NET-018",
        status: "CLOSED",
        title: "Missing VLAN 30 on Trunk",
        rule: "TRUNK_VLAN_MISSING",
        severity: "HIGH",
        device: "SW2-USERS",
        interface: "GigabitEthernet0/1",
        review: "ACCEPTED",
        verification: "VERIFIED",
        finalStatus: "CLOSED",

        diagnosis:
            "VLAN 30 was missing from the allowed VLAN list on SW2-USERS GigabitEthernet0/1.",

        evidence: [
            "PC-STUDENT is configured for VLAN 30.",
            "VLAN 30 was absent from the trunk allowed VLAN list before remediation.",
            "The deterministic checker independently reported TRUNK_VLAN_MISSING with HIGH severity.",
            "PC-STUDENT initially could not reach the VLAN 30 gateway 10.10.30.1.",
            "After remediation, VLAN 30 was restored to the trunk allowed VLAN list."
        ],

        fix:
            "switchport trunk allowed vlan add 30",

        verificationSteps: [
            "The trunk allowed VLAN list contains VLANs 10, 20, 30, 40, 50, 60 and 99.",
            "PC-STUDENT successfully reached 10.10.30.1.",
            "Connectivity test completed with 0% packet loss.",
            "Human review decision was ACCEPTED.",
            "Case verification status was VERIFIED and final status was CLOSED."
        ]
    },

    {
        id: "NET-022",
        status: "CLOSED",
        title: "Guest Isolation ACL",
        rule: "ACL_POLICY_MISMATCH",
        severity: "HIGH",
        device: "R2-CORE",
        interface: "GigabitEthernet0/1.40",
        review: "ACCEPTED",
        verification: "VERIFIED",
        finalStatus: "CLOSED",

        diagnosis:
            "The intended guest-isolation policy was missing for VLAN 40 to VLAN 50 traffic, allowing guest traffic to reach the internal server network before the corrective ACL was applied.",

        evidence: [
            "PC-GUEST uses 10.10.40.100/24 with gateway 10.10.40.1 and is intended for VLAN 40.",
            "R2-CORE GigabitEthernet0/1.40 originally had no ACL and no deny rule for VLAN 40 to VLAN 50 traffic.",
            "ACL 102 was applied inbound on R2-CORE GigabitEthernet0/1.40.",
            "ACL 102 denies traffic from 10.10.40.0/24 to 10.10.50.0/24.",
            "ACL 102 permits remaining traffic from 10.10.40.0/24.",
            "PC-GUEST successfully reached its VLAN 40 gateway 10.10.40.1.",
            "PC-GUEST traffic to 10.10.50.30 was blocked after remediation.",
            "The deterministic checker reported finding_count 0."
        ],

        fix:
            "access-list 102 deny ip 10.10.40.0 0.0.0.255 10.10.50.0 0.0.0.255\naccess-list 102 permit ip 10.10.40.0 0.0.0.255 any\ninterface GigabitEthernet0/1.40\nip access-group 102 in",

        verificationSteps: [
            "ACL 102 contains the required deny rule for VLAN 40 to VLAN 50 traffic.",
            "ACL 102 permits remaining VLAN 40 traffic.",
            "ACL 102 is applied inbound on GigabitEthernet0/1.40.",
            "PC-GUEST reached 10.10.40.1 with 0% packet loss.",
            "PC-GUEST traffic to 10.10.50.30 was blocked.",
            "The deterministic checker reported finding_count 0 with no findings.",
            "Human review decision was ACCEPTED.",
            "Case verification status was VERIFIED and final status was CLOSED."
        ]
    }
];


// ============================================================
// DASHBOARD COUNTERS
// ============================================================

function updateCounters() {

    const total = cases.length;

    const aiDiagnosed = cases.filter(
        item => item.diagnosis
    ).length;

    const reviewed = cases.filter(
        item => item.review === "ACCEPTED"
    ).length;

    const closed = cases.filter(
        item => item.status === "CLOSED"
    ).length;

    document.getElementById("totalCases").textContent = total;
    document.getElementById("aiCases").textContent = aiDiagnosed;
    document.getElementById("reviewedCases").textContent = reviewed;
    document.getElementById("closedCases").textContent = closed;
}


// ============================================================
// RENDER VALIDATED CASES
// ============================================================

function renderCases() {

    const grid = document.getElementById("caseGrid");

    if (!grid) return;

    grid.innerHTML = "";

    cases.forEach((item, index) => {

        const card = document.createElement("div");

        card.className = "case-card";

        card.innerHTML = `
            <div class="case-card-top">
                <span class="case-id">${item.id}</span>
                <span class="badge success">${item.status}</span>
            </div>

            <h3>${item.title}</h3>

            <p>${item.diagnosis}</p>

            <div class="case-meta">
                <span>${item.rule}</span>
                <span>${item.severity}</span>
                <span>${item.device}</span>
            </div>
        `;

        card.addEventListener("click", () => {
            showCase(index);

            document
                .getElementById("caseDetails")
                .scrollIntoView({
                    behavior: "smooth",
                    block: "start"
                });
        });

        grid.appendChild(card);
    });
}


// ============================================================
// SHOW CASE DETAILS
// ============================================================

function showCase(index) {

    const item = cases[index];

    if (!item) return;


    // Header

    document.getElementById("detailsTitle").textContent =
        `${item.id} — ${item.title}`;

    document.getElementById("detailsSubtitle").textContent =
        `${item.device} | ${item.interface}`;


    // Status

    document.getElementById("detailsStatus").textContent =
        item.verification;


    // Basic information

    document.getElementById("detailCaseId").textContent =
        item.id;

    document.getElementById("detailSeverity").textContent =
        item.severity;

    document.getElementById("detailRule").textContent =
        item.rule;

    document.getElementById("detailDevice").textContent =
        item.device;


    // AI Diagnosis

    document.getElementById("detailDiagnosis").textContent =
        item.diagnosis;


    // Evidence

    const evidenceList =
        document.getElementById("detailEvidence");

    evidenceList.innerHTML = "";

    item.evidence.forEach(evidence => {

        const li = document.createElement("li");

        li.textContent = evidence;

        evidenceList.appendChild(li);
    });


    // Recommended Fix

    document.getElementById("detailFix").textContent =
        item.fix;


    // Verification

    const verificationList =
        document.getElementById("detailVerification");

    verificationList.innerHTML = "";

    item.verificationSteps.forEach(step => {

        const li = document.createElement("li");

        li.textContent = step;

        verificationList.appendChild(li);
    });


    // Human Review

    document.getElementById("detailReview").textContent =
        item.review;

    document.getElementById("detailVerificationStatus").textContent =
        item.verification;

    document.getElementById("detailFinalStatus").textContent =
        item.finalStatus;


    // Highlight selected case

    document.querySelectorAll(".case-card").forEach(card => {
        card.classList.remove("selected");
    });

    const cards = document.querySelectorAll(".case-card");

    if (cards[index]) {
        cards[index].classList.add("selected");
    }
}


// ============================================================
// AI DIAGNOSIS SUMMARY
// ============================================================

function renderDiagnosisSummary() {

    const list =
        document.getElementById("diagnosisList");

    if (!list) return;

    list.innerHTML = "";

    cases.forEach(item => {

        const entry = document.createElement("div");

        entry.className = "diagnosis-item";

        entry.innerHTML = `
            <div>
                <strong>${item.id}</strong>
                <span>${item.title}</span>
            </div>

            <div>
                <span>${item.rule}</span>
                <span class="severity">${item.severity}</span>
            </div>
        `;

        list.appendChild(entry);
    });
}


// ============================================================
// INITIALIZE DASHBOARD
// ============================================================

document.addEventListener("DOMContentLoaded", () => {

    updateCounters();

    renderCases();

    renderDiagnosisSummary();

    console.log("NetResolve AI Dashboard initialized.");
    console.log("Validated cases:", cases);

});
