# Permissions

| Permission | Purpose |
| --- | --- |
| `storage` | Persist settings, local statistics, and activity. |
| `alarms` | Schedule expiration for temporary pauses. The timestamp is also checked after worker restart. |
| `declarativeNetRequest` | Enable static and dynamic request rules. |
| `activeTab` | Read the active page URL when the user opens the popup. |
| `scripting` | Register an isolated cosmetic content script after explicit site-access approval. |
| Optional `declarativeNetRequestFeedback` | Inspect recent matched DNR rules for the statistics page. |
| Optional HTTP and HTTPS host patterns | Run cosmetic filtering on sites the user has authorized. |

No `<all_urls>` host permission is requested at installation. Network filtering does not require page host access. The all-sites cosmetic option uses a separate permission prompt, and the popup can request access for only the currently active website.
