# W04 coordination proposal (independent makeup)

W03 PR #2 is merged. Proposed owner: Xiyan Lin, Feature Set 1 Core Authentication. Other four feature sets are outside this independent assignment; no owners are asserted. Confirm instructor approval for the independent assignment and team activity, then share this plan via Teams or the channel the instructor specifies.

Conventions: req.user contains safe current user information loaded from the server session. Public registration always assigns customer. API unauthenticated = JSON 401; authenticated but forbidden = JSON 403. Page unauthenticated = /login redirect; wrong role = HTML 403. Configure MONGODB_URI, MONGODB_DB_NAME, SESSION_SECRET locally and on Render; set production NODE_ENV and TRUST_PROXY=1 only on trusted HTTPS proxy. Do not share secrets in Teams. Test guest, customer and admin using separate sessions. Review and merge core auth first once approved; subsequent feature sets depend on it.
