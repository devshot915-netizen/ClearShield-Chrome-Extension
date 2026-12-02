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

No `<all_urls>` host permission is requested at installation. Network filtering and the manual current-tab cleanup do not require page host access. Manual cleanup uses the temporary `activeTab` grant after the user opens the extension. Automatic cosmetic filtering can request optional all-sites host access only after the user explicitly enables it in the dashboard.
