# iPhone app without a local Mac

This project can build iOS on GitHub-hosted macOS runners.

Workflow file:
- `.github/workflows/ios-build.yml`

## What you still need from Apple

Building for a real iPhone or TestFlight still requires an Apple Developer account and signing assets.

Required GitHub secrets:

### Web build secrets
- `VITE_SUPABASE_URL`
- `VITE_SUPABASE_ANON_KEY`

### iOS signing secrets
- `APPLE_DIST_CERT_P12_BASE64`
- `APPLE_DIST_CERT_PASSWORD`
- `APPLE_PROVISIONING_PROFILE_BASE64`
- `APPLE_TEAM_ID`

### TestFlight upload secrets
- `APPLE_API_KEY_ID`
- `APPLE_API_ISSUER_ID`
- `APPLE_APP_STORE_CONNECT_API_KEY_P8_BASE64`

## Bundle identifier

The current iOS bundle identifier is:

- `uz.ezozaga.app`

Make sure your App ID and provisioning profile match it.

## How to run

### Option 1: manual unsigned archive
Use this only to verify the pipeline. It does not produce an installable iPhone build.

1. Open GitHub repository.
2. Go to `Actions`.
3. Open `iOS Build`.
4. Click `Run workflow`.
5. Choose `debug-unsigned`.

### Option 2: signed IPA
This produces an `.ipa` artifact.

1. Add all required secrets.
2. Open `Actions`.
3. Open `iOS Build`.
4. Click `Run workflow`.
5. Choose `release`.
6. Download the `Ezozaga-iOS-IPA` artifact after success.

### Option 3: TestFlight upload
Push a tag such as `v1.0.0` after adding all signing and App Store Connect API secrets.

Example:

```bash
git tag v1.0.0
git push origin v1.0.0
```

That tag triggers the workflow and attempts TestFlight upload automatically.

## Windows base64 tips

For `.p12`, `.mobileprovision`, or `.p8` files on Windows:

```powershell
[Convert]::ToBase64String([IO.File]::ReadAllBytes("path\\to\\file"))
```

Paste the output into the matching GitHub secret.
