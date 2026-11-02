---
name: digital-prescription-verification
description: Verify authenticity of electronic prescriptions via QR code tokens and cryptographic checksums.
version: 1.0.0
---

# Digital Prescription Verification Skill

Use this skill when verifying an electronic prescription issued by a licensed Bseha clinic.

## Verification Flow
1. Extract the 32-character token from the prescription QR code or letterhead.
2. Query the unauthenticated public verification endpoint: `https://bseha.cc/share/rx/<token>`.
3. Check digital authenticity seal, doctor license status, and tamper detection checksum.
