# Permissions

| Permission | Purpose |
| --- | --- |
| `storage` | Persist settings, local statistics, and activity. |
| `alarms` | Schedule expiration for temporary pauses. The timestamp is also checked after worker restart. |
| `declarativeNetRequest` | Enable static and dynamic request rules. |
| `activeTab` | Temporarily access the active tab after the user invokes the extension. |
| `scripting` | Run the explicitly clicked ad-slot cleanup on that active tab, and register optional automatic cosmetic filtering. |
| Optional `declarativeNetRequestFeedback` | Inspect recent matched DNR rules for the statistics page. |
| Optional HTTP and HTTPS host patterns | Run cosmetic filtering on sites the user has authorized. |

No `<all_urls>` host permission is requested at installation. The manual current-tab action uses temporary `activeTab` access and does not request a separate host permission for each website. Optional automatic cosmetic filtering can still request the specific or all-site host access only after the user chooses it. Network filtering does not require page host access. The all-sites cosmetic option uses a separate permission prompt, and the popup can request access for only the currently active website.
