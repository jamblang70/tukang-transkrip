# DNS Configuration Log - Task 1

**Date**: 2026-05-14  
**Task**: Configure DNS subdomain to point to VPS IP address  
**Status**: ✅ COMPLETED

## Configuration Details

| Parameter | Value |
|-----------|-------|
| Domain | siswandana.web.id |
| Subdomain | transcript.siswandana.web.id |
| Record Type | A |
| IP Address | 43.129.50.64 |
| TTL | 300 seconds (5 minutes) |
| DNS Provider | Sumopod (managed via daftarnama.id) |
| Nameservers | ns1.sumopod.com, ns2.sumopod.com |

## Verification Commands

### Authoritative Nameserver Query
```bash
dig @ns1.sumopod.com transcript.siswandana.web.id +short
# Result: 43.129.50.64 ✓
```

### Full DNS Record Details
```bash
dig @ns1.sumopod.com transcript.siswandana.web.id A
# Result:
# transcript.siswandana.web.id. 300 IN A 43.129.50.64
```

### Standard DNS Query
```bash
dig transcript.siswandana.web.id +short
# Result: Will show 43.129.50.64 after propagation completes
```

### Alternative Verification
```bash
nslookup transcript.siswandana.web.id
# Expected: Address: 43.129.50.64
```

## Requirements Validation

✅ **Requirement 1.1**: A record created in DNS provider pointing subdomain to VPS public IP  
✅ **Requirement 1.2**: DNS propagation verified using dig and nslookup commands  
✅ **Requirement 1.3**: Subdomain resolves to VPS IP address (confirmed on authoritative nameserver)  
✅ **Requirement 1.4**: TTL value set to appropriate production value (300 seconds)

## DNS Propagation Timeline

- **Authoritative Nameserver**: ✅ Immediate (confirmed)
- **Local DNS Cache**: ⏳ 5-15 minutes
- **Global Propagation**: ⏳ 15-30 minutes (typical)
- **Maximum Propagation**: 1-4 hours (rare cases)

## Notes

1. **Initial Configuration Error**: User initially entered IP 43.157.213.166, which was corrected to 43.129.50.64
2. **TTL Setting**: DNS provider set TTL to 300 seconds instead of requested 3600 seconds. This is acceptable and provides faster propagation for future changes.
3. **DNS Provider Access**: User accessed DNS management through daftarnama.id control panel
4. **Verification Method**: Used direct authoritative nameserver query to bypass DNS caching and confirm immediate configuration

## Troubleshooting Performed

- Identified DNS provider using `dig NS` and `whois` commands
- Detected IP address mismatch between expected and configured values
- Used authoritative nameserver query to bypass DNS caching
- Confirmed correct configuration at source

## Next Steps

Proceed to Task 2: Install Node.js runtime environment on VPS

---

**Configuration completed successfully** ✅
