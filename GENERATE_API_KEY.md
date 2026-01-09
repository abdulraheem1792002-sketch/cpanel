# Generate cPanel API Key via SSH Terminal

## Quick Command (JSON Output)

### Option 1: Single-Line Command (Recommended - Avoids Shell Issues)

Copy and paste this entire command as ONE line (replace `YOUR_EMAIL@example.com` with your actual email):

```bash
curl -G "https://manage2.cpanel.net/XMLregisterAuth.cgi" --data-urlencode "output=JSON" --data-urlencode "user=YOUR_EMAIL@example.com" --data-urlencode "pickup=production" --data-urlencode "service=license-suite-2000"
```

### Option 2: Multi-Line Command

If you prefer multi-line format, run this command in your SSH terminal:

```bash
curl -G "https://manage2.cpanel.net/XMLregisterAuth.cgi" \
  --data-urlencode "output=JSON" \
  --data-urlencode "user=YOUR_EMAIL@example.com" \
  --data-urlencode "pickup=production" \
  --data-urlencode "service=license-suite-2000"
```

### ⚠️ Common Mistake: Incorrect Quoting

**WRONG** (nested quotes - will cause "user param must be defined" error):
```bash
--data-urlencode "user="abubakar.shafeeq@itcs.com.pk""
```

**CORRECT** (entire key=value in quotes):
```bash
--data-urlencode "user=abubakar.shafeeq@itcs.com.pk"
```

The entire `key=value` pair should be in quotes, NOT the value alone!

## Alternative: Using URL Encoding Manually

If the above doesn't work, you can manually URL-encode and use:

```bash
curl "https://manage2.cpanel.net/XMLregisterAuth.cgi?output=JSON&user=YOUR_EMAIL%40example.com&pickup=production&service=license-suite-2000"
```

## With Basic Authentication (if required)

Some cPanel accounts require Basic Auth. If you get authentication errors, use:

```bash
curl -G "https://manage2.cpanel.net/XMLregisterAuth.cgi" \
  --data-urlencode "output=JSON" \
  --data-urlencode "user=YOUR_EMAIL@example.com" \
  --data-urlencode "pickup=production" \
  --data-urlencode "service=license-suite-2000" \
  -u "YOUR_EMAIL@example.com:YOUR_PASSWORD"
```

### Working Example (with your credentials)

**Copy and paste this EXACT command as ONE line:**

```bash
curl -G "https://manage2.cpanel.net/XMLregisterAuth.cgi" --data-urlencode "output=JSON" --data-urlencode "user=abubakar.shafeeq@itcs.com.pk" --data-urlencode "pickup=production" --data-urlencode "service=license-suite-2000" -u "abubakar.shafeeq@itcs.com.pk:123@Itcs"
```

**Or if you prefer multi-line (make sure NO spaces after the backslash `\`):**

```bash
curl -G "https://manage2.cpanel.net/XMLregisterAuth.cgi" \
--data-urlencode "output=JSON" \
--data-urlencode "user=abubakar.shafeeq@itcs.com.pk" \
--data-urlencode "pickup=production" \
--data-urlencode "service=license-suite-2000" \
-u "abubakar.shafeeq@itcs.com.pk:123@Itcs"
```

**Critical Notes:**
- ✅ Use `=` not `-` in parameters: `pickup=production` NOT `pickup-production`
- ✅ No nested quotes: `"user=email"` NOT `"user="email""`
- ✅ No spaces after backslash `\` if using multi-line
- ✅ Copy the entire command exactly as shown

## Pretty Print JSON Response

To format the JSON response nicely, pipe it through `jq`:

```bash
curl -G "https://manage2.cpanel.net/XMLregisterAuth.cgi" \
  --data-urlencode "output=JSON" \
  --data-urlencode "user=YOUR_EMAIL@example.com" \
  --data-urlencode "pickup=production" \
  --data-urlencode "service=license-suite-2000" | jq .
```

If `jq` is not installed, you can use `python`:

```bash
curl -G "https://manage2.cpanel.net/XMLregisterAuth.cgi" \
  --data-urlencode "output=JSON" \
  --data-urlencode "user=YOUR_EMAIL@example.com" \
  --data-urlencode "pickup=production" \
  --data-urlencode "service=license-suite-2000" | python -m json.tool
```

## Expected Response

On success, you'll get a JSON response like:

```json
{
  "XMLregisterAuth": {
    "key": "pkXXXXXXXXXXXXXXXXXXXXXXXX",
    "ip": "YOUR_IP_ADDRESS",
    "reason": "Successfully registered license-suite-2000 on YOUR_IP_ADDRESS",
    "status": "1"
  }
}
```

**Important:** Copy the `key` value - this is your API key!

## Extract API Key Only

To extract just the API key value:

```bash
curl -G "https://manage2.cpanel.net/XMLregisterAuth.cgi" \
  --data-urlencode "output=JSON" \
  --data-urlencode "user=YOUR_EMAIL@example.com" \
  --data-urlencode "pickup=production" \
  --data-urlencode "service=license-suite-2000" | jq -r '.XMLregisterAuth.key'
```

Or with Python:

```bash
curl -G "https://manage2.cpanel.net/XMLregisterAuth.cgi" \
  --data-urlencode "output=JSON" \
  --data-urlencode "user=YOUR_EMAIL@example.com" \
  --data-urlencode "pickup=production" \
  --data-urlencode "service=license-suite-2000" | python -c "import sys, json; print(json.load(sys.stdin)['XMLregisterAuth']['key'])"
```

## Save API Key to File

To save the API key directly to a file:

```bash
curl -G "https://manage2.cpanel.net/XMLregisterAuth.cgi" \
  --data-urlencode "output=JSON" \
  --data-urlencode "user=YOUR_EMAIL@example.com" \
  --data-urlencode "pickup=production" \
  --data-urlencode "service=license-suite-2000" | jq -r '.XMLregisterAuth.key' > api_key.txt
```

## Troubleshooting

### Error: "user param must be defined" or "status": "0"
**Cause:** Incorrect quoting in the curl command

**Solution:** 
- ❌ **Wrong:** `--data-urlencode "user="email@example.com""` (nested quotes)
- ✅ **Correct:** `--data-urlencode "user=email@example.com"` (entire key=value in quotes)

Make sure there are NO quotes around the value inside the `--data-urlencode` parameter.

### Error: "status": "0" (other reasons)
- Check that your email address is correct
- Verify your pickup phrase is "production" (case-sensitive)
- Ensure your account has access to the service

### Error: 401 Unauthorized
- Try adding Basic Auth with `-u "email:password"`
- Verify your partner account credentials

### Error: Invalid service
- Try changing `service=license-suite-2000` to `service=M2API`
- Check with cPanel support which service name your account uses

## Update Your .env File

After getting the API key, update your `.env` file:

```env
CPANEL_API_KEY=your_generated_api_key_here
```

