# cPanel Partner API Documentation

## Official API Endpoints

### 1. Register/Authenticate to Get API Key
**Endpoint:** `XMLregisterAuth.cgi`  
**Method:** `GET`  
**Base URL:** `https://manage2.cpanel.net/`

#### Parameters:
- `output` (required): `JSON` or `XML`
- `user` (required): Your Partner account email
- `pickup` (required): Your pickup phrase/passphrase
- `service` (required): Service name (e.g., `license-suite-2000`)

#### Example Request:
```
GET https://manage2.cpanel.net/XMLregisterAuth.cgi?output=JSON&user=abubakar.shafeeq@itcs.com.pk&pickup=itcsdev&service=license-suite-2000
```

#### Example Response (XML):
```xml
<XMLregisterAuth key="pkyouccPx_TtubfckGQkXkI5" ip="154.192.45.79" reason="Successfully registered license-suite-2000 on 154.192.45.79" status="1" />
```

#### Example Response (JSON):
```json
{
  "XMLregisterAuth": {
    "key": "pkyouccPx_TtubfckGQkXkI5",
    "ip": "154.192.45.79",
    "reason": "Successfully registered license-suite-2000 on 154.192.45.79",
    "status": "1"
  }
}
```

**Important:** Extract the `key` value from the response - this is your API key for subsequent requests.

---

### 2. Add License
**Endpoint:** `XMLlicenseAdd.cgi`  
**Method:** `GET`  
**Base URL:** `https://manage2.cpanel.net/`

#### Parameters:
- `output` (required): `JSON` or `XML`
- `key` (required): API key from `XMLregisterAuth.cgi`
- `package` (required): License package type (`admin` or `pro`)
- `ip` (required): Server IP address (IPv4 format)
- `term` (required): License term (`monthly` or `yearly`)
- `user` (optional): Partner account email (may be required for some accounts)

#### Example Request:
```
GET https://manage2.cpanel.net/XMLlicenseAdd.cgi?output=JSON&key=pkyouccPx_TtubfckGQkXkI5&package=admin&ip=192.168.1.1&term=monthly&user=abubakar.shafeeq@itcs.com.pk
```

#### Example Response (XML - Success):
```xml
<XMLlicenseAdd key="CPANEL-ADMIN-XXXXX-XXXXXX" ip="192.168.1.1" reason="Successfully added license" status="1" />
```

#### Example Response (XML - Error):
```xml
<XMLlicenseAdd reason="Invalid API key" status="0" />
```

#### Example Response (JSON):
```json
{
  "XMLlicenseAdd": {
    "key": "CPANEL-ADMIN-XXXXX-XXXXXX",
    "ip": "192.168.1.1",
    "reason": "Successfully added license",
    "status": "1"
  }
}
```

**Status Codes:**
- `status="1"` = Success
- `status="0"` = Failure (check `reason` for details)

---

## Postman Setup Guide

### Step 1: Register to Get API Key

1. **Method:** `GET`
2. **URL:** 
   ```
   https://manage2.cpanel.net/XMLregisterAuth.cgi
   ```
3. **Params Tab:**
   - `output`: `JSON`
   - `user`: `abubakar.shafeeq@itcs.com.pk`
   - `pickup`: `itcsdev`
   - `service`: `license-suite-2000`
4. **Send Request**
5. **Copy the `key` value from response**

### Step 2: Add License

1. **Method:** `GET`
2. **URL:**
   ```
   https://manage2.cpanel.net/XMLlicenseAdd.cgi
   ```
3. **Params Tab:**
   - `output`: `JSON`
   - `key`: `[paste the key from Step 1]`
   - `package`: `admin` (or `pro`)
   - `ip`: `192.168.1.1` (your server IP)
   - `term`: `monthly`
   - `user`: `abubakar.shafeeq@itcs.com.pk` (optional but recommended)
4. **Send Request**
5. **Check response:**
   - If `status="1"`: Success! License key is in the `key` field
   - If `status="0"`: Check the `reason` field for error details

---

## Common Errors

### 401 Unauthorized
**Cause:** Invalid or expired API key  
**Solution:** 
- Re-register using `XMLregisterAuth.cgi` to get a fresh API key
- Ensure the `key` parameter matches exactly what was returned from registration
- Verify your pickup phrase is correct

### Empty Reason Field
**Cause:** Authentication failed but API didn't provide specific reason  
**Solution:**
- Double-check all parameters are correct
- Ensure `user` parameter matches your Partner account email
- Verify the API key hasn't expired

### Invalid IP Address
**Cause:** IP address format is incorrect  
**Solution:**
- Use valid IPv4 format: `xxx.xxx.xxx.xxx`
- Ensure IP is not already licensed
- Check IP is not in a reserved range

---

## Environment Variables

Add these to your `.env` file:

```env
# Option 1: Direct API Key (if you already have one)
CPANEL_API_KEY=your_api_key_here

# Option 2: Auto-register (system will get API key automatically)
CPANEL_USER=abubakar.shafeeq@itcs.com.pk
CPANEL_PICKUP=itcsdev
CPANEL_SERVICE=license-suite-2000
```

---

## Testing in Postman

### Quick Test Collection

1. **Register Request:**
   ```
   GET https://manage2.cpanel.net/XMLregisterAuth.cgi?output=JSON&user=abubakar.shafeeq@itcs.com.pk&pickup=itcsdev&service=license-suite-2000
   ```

2. **Add License Request (replace KEY with actual key):**
   ```
   GET https://manage2.cpanel.net/XMLlicenseAdd.cgi?output=JSON&key=KEY&package=admin&ip=1.2.3.4&term=monthly&user=abubakar.shafeeq@itcs.com.pk
   ```

---

## Notes

- API keys from `XMLregisterAuth.cgi` may expire - you may need to re-register periodically
- The `user` parameter in `XMLlicenseAdd.cgi` should match the email used in registration
- Always check the `status` field in the response before using the license key
- The API may return XML even when `output=JSON` is specified - handle both formats

