{
  onunhandledrejection = e => e.preventDefault(runtime.onExtensionLoaded.dispatch());
  let { action, commands, contentSettings, declarativeNetRequest, privacy, runtime, tabs, webRequest } = chrome;
  let { images, javascript } = contentSettings;
  let tabIds;
  let f = (flag, tabOrReq) => {
    let $0 = tabOrReq.url;
    if ($0[0] !== "h")
      return;
    let primaryPattern;
    let $1 = [javascript, images];
    if (flag)
      return ($1 = $1[flag]).get({ primaryUrl: $0 }, v =>
        $1.set({
          primaryPattern: (new URL($0)).origin + "/*",
          setting: v.setting === "allow" ? "block" : "allow"
        }, () =>
          tabs.reload(tabOrReq.id)
        )
      );
    let i = 2;
    while (i)
      $1[--i] = new Promise(resolve => {
        let promise = $1[i];
        return promise.get({ primaryUrl: $0 }, v =>
          resolve(
            v.setting === "allow" ||
            promise.set({
              primaryPattern: primaryPattern ??= (new URL($0)).origin + "/*",
              setting: "allow"
            })
          )
        )
      });
    Promise.all($1)
    .then(v => (
      declarativeNetRequest.updateSessionRules({
        addRules: [{
          id: 2,
          priority: 2147483647,
          action: { type: "block" },
          condition: {
            resourceTypes: ["main_frame"],
            requestMethods: ["get"],
            responseHeaders: [{
              header: "cf-mitigated",
              values: ["challenge"]
            }],
            excludedTabIds: tabIds
          }
        }],
        removeRuleIds: [1, 2]
      }),
      tabs.get($1, $2 =>
        $2.status === "complete"
          ? tabs.reload($1, $0)
          : tabs.onUpdated.addListener($2 = (tabId, info) =>
            tabId === $1 && info.status === "complete" && (
              tabs.onUpdated.removeListener($2),
              tabs.reload($1, $0)
            )
          )
      ),
      $0 = () =>
        tabs.onUpdated.addListener($0 = (tabId, info) =>
          (tabId === $1 && info.status === "complete") && (
            tabs.onUpdated.removeListener($0),
            $0 = () => (
              v[0] ?? javascript.set({ primaryPattern, setting: "block" }),
              v[1] ?? images.set({ primaryPattern, setting: "block" }),
              tabIds.splice(tabIds.indexOf($1), 1),
              declarativeNetRequest.updateSessionRules({
                addRules: [{
                  id: 1,
                  priority: 2147483647,
                  action: { type: "block" },
                  condition: {
                    resourceTypes: ["main_frame"],
                    requestMethods: ["get"],
                    responseHeaders: [{
                      header: "cf-mitigated",
                      values: ["challenge"]
                    }],
                    tabIds: tabIds.length ? tabIds : null
                  }
                }],
                removeRuleIds: [1, 2]
              }),
              webRequest.onBeforeRequest.removeListener($0)
            ),
            primaryPattern
              ? webRequest.onBeforeRequest.addListener($0, {
                types: ["main_frame"],
                urls: ["<all_urls>"],
                tabId: $1
              })
              : $0()
          )
        )
    ));
    return (tabIds ??= []).push($1 = tabOrReq.tabId);
  }
  action.onClicked.addListener(tab => f(1, tab));
  commands.onCommand.addListener(f);
  declarativeNetRequest.onRuleMatchedDebug.addListener(({ rule, request }) =>
    rule.ruleId === 1 &&
    request.documentLifecycle === "active" &&
    f(0, request)
  );
  runtime.onExtensionLoaded.addListener(() => (
    declarativeNetRequest.updateSessionRules({
      addRules: [{
        id: 1,
        priority: 2147483647,
        action: { type: "block" },
        condition: {
          resourceTypes: ["main_frame"],
          requestMethods: ["get"],
          responseHeaders: [{
            header: "cf-mitigated",
            values: ["challenge"]
          }]
        }
      }],
      removeRuleIds: [1, 2]
    }),
    privacy.network.networkPredictionEnabled.set({ value: !1 })
  ));
}