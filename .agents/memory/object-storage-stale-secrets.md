---
name: object storage stale-secret 401
description: Object storage signing fails with sidecar 401 when bucket secrets are inherited/stale; setupObjectStorage won't self-heal and the agent can't delete secrets.
---

# Object storage "Failed to sign object URL, errorcode: 401"

Symptom: presigned-upload endpoint returns 500; server log shows
`Failed to sign object URL, errorcode: 401, make sure you're running on Replit`
even though `DEFAULT_OBJECT_STORAGE_BUCKET_ID` / `PUBLIC_OBJECT_SEARCH_PATHS` /
`PRIVATE_OBJECT_DIR` are all set.

Diagnosis that pins it: probe the sidecar directly —
`POST http://127.0.0.1:1106/object-storage/signed-object-url` with a valid
`{bucket_name,object_name,method,expires_at}` body. A 401 here (and `/token`
returning `no allowed resources`, credential JWT payload `e30`=`{}`) means the
workspace has **no grant** for the bucket the secrets point to — typically the
repl was forked/copied and inherited the parent's bucket id.

**Why this is a dead end for the agent:** `setupObjectStorage()` is idempotent on
**secret presence**, so it reports `alreadySetUp:true` and refuses to re-provision.
The three keys are stored as **global secrets**, and the agent cannot delete or
modify secrets (`deleteEnvVars` only touches env-scoped vars, not secrets).

**How to apply:** Don't loop on `setupObjectStorage()`. Ask the user to delete the
three object-storage secrets in the Secrets pane (or create a bucket via the Object
Storage tool), then re-run `setupObjectStorage()` to provision a fresh, owned bucket.
No data loss when signing never worked — nothing was ever uploaded.
