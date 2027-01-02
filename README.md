# Calendar ToDo Website

Calendar ToDo公式サイトのソースコードです。AstroのMinimal構成を使用した、UIフレームワークを含まない静的サイトです。

- 日本語: `/`
- English: `/en/`

## 必要な環境

- Node.js 26.15.1（`.nvmrc`）
- npm 11系または12系

## 開発

```sh
nvm use
npm install
npm run dev
```

## 検証

```sh
npm run check
npm run build
npm run check:dist
npm run test:automation
npm run test:legal
npm run test:smoke
npm run test:e2e
```

`check:dist`はビルド後に実行し、日英のページと404、ポリシーJSON、サイトマップ、Cloudflare用ヘッダーの生成を確認します。Cloudflare上のレスポンスヘッダーと公開環境での表示は、後述のプレビュー検証で確認します。

`test:smoke`はビルド後に実行します。一時的なローカルサーバーを自動起動・停止し、日英8ページ、言語リンク、ポリシーJSON、404、画像・CSS・JavaScriptの配信と`_headers`のコピーを検証します。追加のサービスや認証情報は不要です。

`check:dist`と`test:smoke`は、共通の契約検証で規約4ページの本文・更新日と`/legal/policy.json`の互換性も確認します。HTML解析用の`parse5`は開発依存で、公開サイトには組み込みません。

- 各規約の本文領域に、現在の主要見出しすべてと各セクションの空でない本文、問い合わせ先の`mailto:`リンクが必要です。フッター、コメント、スクリプト、テンプレート、`hidden` / `aria-hidden="true"`の内容は本文の代わりになりません。
- 利用規約の日英の`<time datetime>`と表示日付は`terms.version`、プライバシーポリシーの日英は`privacy.version`に一致させます。日付は実在する`YYYY-MM-DD`とし、2文書の版は別々に更新できます。
- JSONの`terms` / `privacy` / `support`と既存の文字列フィールド、日英の公開URLを維持します。追加フィールドは許可します。規約2文書の最低版`2026-08-12`とJSON上限128 KiBは、iOSアプリの`LegalPolicyLinks.swift` / `LegalPolicyResponseValidator.swift`に対応します。アプリ側の契約変更時は、この検証も確認してください。

`test:legal`はビルド後に実行し、生成物をメモリ上で変更した異常ケースを検証します。本文・見出し・連絡先の欠落、日付の不一致や不正日付、不正JSON・キー・型・URL、旧版、サイズ超過、不正UTF-8を拒否することを確認します。生成物や本番サイトは変更せず、外部への通信も行いません。

規約本文を変更するときは、変更した文書の日英とJSONの版を合わせて更新します。誤字など版を変えない修正は、その理由をPRに記載してください。見出しや問い合わせ先を意図して変更する場合は、契約検証の期待値もレビュー対象にします。これらの検証は本文の欠落と形式の不整合を検出するもので、文章の法的妥当性・翻訳品質・CSSによる表示・実機での同意フローは別途確認が必要です。本番監視はこの検証には含みません。

GitHub ActionsのCIはすべてのPR、`main`へのpush、手動実行で同じ検証を行います。Node.jsは`.nvmrc`を使用し、依存関係は`npm ci`でインストールします。ブラウザーテストも既存の`Validate`内で実行するため、ブランチ保護の必須チェック名は変わりません。

### ブラウザーテスト（Playwright）

初回とPlaywright更新後は、対応するブラウザーをインストールします。Linuxでは`--with-deps`でOS依存も準備します。

```sh
npx playwright install --with-deps chromium webkit
npm run build
npm run test:e2e
```

`test:e2e`は`playwright.config.ts`の設定に従って`astro preview`を`http://127.0.0.1:4322`で起動し、終了時に停止します。別のポートを使う場合は`PLAYWRIGHT_PORT=4339 npm run test:e2e`のように指定します（1〜65535の整数）。`--ignore-lock`でAstroの自動バックグラウンド起動を抑え、Playwrightがプロセスを管理します。このテスト用サーバーは`astro preview stop/status`の管理対象外です。既存のサーバーは再利用しないため、指定したポートは空けてください。テスト対象は直前にビルドした`dist`です。サイトを変更した場合は、再ビルドしてから実行してください。

Chromium・WebKitのPC表示と、Pixel 7・iPhone 13相当のモバイル表示で、`tests/e2e`の同じテストを実行します。

- 日英8ページの表示、言語切替先、横方向のはみ出し
- トップ・サポートページの言語切替往復とセクション内のスクロール位置復元
- 本文のアンカーが固定ヘッダーに隠れず、ヘッダー内の言語リンクを表示するときに本文が動かないこと
- 切替先のCSSが遅れても、読み込み時のアンカー移動で復元位置が上書きされないこと
- 読み込み中の操作で復元を中止し、復元後のキーボード・スクロールバー相当のスクロールを妨げないこと
- `sessionStorage`を利用できない場合のセクション移動
- キーボードでの本文への移動、フッターからの主要ページへの移動
- スクロールに応じた製品画像の読み込み
- トップ画像と開発者欄のサムネイルから、日英それぞれの紹介動画・2026年の振り返り動画を新しいタブで開く動作（YouTubeへの通信はテスト内で代替）
- 幅320px・文字サイズ200%での動画リンクの収まりと、トップ画像の再生ラベルと説明文の間隔
- 幅320pxでのFAQの開閉とEnter・Spaceキー操作
- 全9 HTMLページのライト・ダーク両モードでのヘッダーのスタイルとApp Storeリンク
- 各テスト中の未処理JavaScriptエラーとCSP違反

通常の操作テストはライトモードと動きを抑える設定で実行します。AstroのプレビューサーバーはCloudflareの`_headers`を適用しないため、Playwrightが`dist/_headers`の`/*`のCSPをローカルのナビゲーション応答に付けます。ページ読み込み前から`securitypolicyviolation`を監視し、遷移前の違反もテスト失敗にします。画像差分比較、実機Safari、Cloudflare配信時に追加されるスクリプトやヘッダーは対象外です。

サポートページの復元テストは画面の高さを400pxにし、日英どちらもセクションが画面内に収まらないことを確認します。単なるアンカー移動だけでは通らない構成です。横幅は`innerWidth`ではなく`document.documentElement.clientWidth`と設定した画面幅を基準に検証します。

読書位置を保存できた場合はハッシュなしで言語を切り替えます。CSSが遅れて届くと、WebKitがセクション先頭へ移動する処理が`load`後の最初の描画より遅くなることがあります。このため、読み込み処理からいったんブラウザーに制御を戻し、次のタスクで描画直前の復元を予約します。復元は一度だけ行い、`history.replaceState`でURLにハッシュを追加します。復元前の入力・スクロールや別のアンカーへの移動を優先し、復元後は再補正しません。ストレージを利用できない場合は通常のアンカー移動にフォールバックします。

固定ヘッダーの高さは本文とフッターの`scroll-margin-top`に指定します。言語リンクにはヘッダーより下の表示領域を`scroll-margin-bottom`として指定し、リンクを画面中央に寄せる操作でも本文がスクロールしないようにします。

ページ遷移の開始設定を`public/styles/view-transitions.css`で先に読み込み、外部の通常スクリプト`public/scripts/view-transitions.js`が最初の描画前に`pageswap` / `pagereveal`を登録します。省略されたアニメーションの`ready`の拒否は、そのPromiseで処理します。テスト側では例外を除外せず、すべての`pageerror`を失敗として扱います。遷移アニメーション自体の見た目は、このテストでは判定しません。

```sh
# ブラウザーを絞って実行
npm run test:e2e -- --project=chromium
# UIで実行・確認
npm run test:e2e:ui
# 直前のHTMLレポートを開く
npx playwright show-report
```

CIのOSはUbuntu 24.04に固定し、`ubuntu-latest`の切替でブラウザーのネイティブ依存が変わらないようにします。`npx playwright install-deps chromium webkit`と`npx playwright install --only-shell chromium webkit`を別ステップで実行し、OSパッケージとブラウザー本体の取得状況を分けて確認できます。4構成は`Validate`内で実行します。ブラウザーのキャッシュは、復元時間と再ダウンロード時間が同程度でLinuxのOS依存はキャッシュできないという[公式の説明](https://playwright.dev/docs/ci#caching-browsers)に従い追加していません。

`CI=true`または`CI=1`のときは、安定性を優先して1ワーカー・再試行1回とし、再試行だけ成功した不安定なテストも失敗として扱います。`CI=false`・`CI=0`・未設定では通常のローカル設定になり、ワーカー数はPlaywrightの既定値を使用します。必要に応じて`npm run test:e2e -- --workers=2`で調整できます。

失敗時のスクリーンショットと再試行時のTrace、HTMLレポートを`playwright-report`アーティファクトとして7日間保存します。ローカルの`playwright-report/`と`test-results/`はGit管理対象外・型チェックの対象外です。再試行のないローカル実行でTraceが必要な場合は、`npm run test:e2e -- --trace retain-on-failure`を使ってください。

## 依存関係の更新

DependabotがnpmとGitHub Actionsを毎週月曜03:00 UTCに確認します。通常の更新PRはエコシステムごとに最大5件とし、まとめずに個別に作成します。メジャー更新も検知対象に残します。

- npmのパッチ更新だけをオートマージ対象にします。複数の依存を含むセキュリティ更新では、すべてがパッチ更新であることが条件です。
- マイナー・メジャー更新、`0.x`のマイナー更新、プレリリース、GitHub Actions更新は手動レビューします。
- 自動マージはコミットが1件のPRに限ります。追加コミットがあるPRは、元のDependabot更新がパッチ更新でも手動レビューします。
- セキュリティ更新も同じ分類を適用し、自動化の対象外なら優先してレビューします。
- `sharp`などの開発依存も画像生成やビルドに影響するため、開発依存という理由だけで検証を省略しません。

CIの`Validate`は、`.nvmrc`のNode.jsを使用し、`npm ci`、自動マージとSVGO通知のテスト、型チェック、ビルド、生成物の確認、規約契約の異常ケース、配信テスト、Playwrightのブラウザーテストを実行します。ActionsはコミットSHAに固定し、その更新もDependabotで検知します。

### SVGOの修正版を追跡する（Issue #41）

[SVGO release monitor](https://github.com/yugook/CalendarToDo-Website/actions/workflows/svgo-release.yml)は毎日09:15（日本時間）と監視処理の`main`反映時に実行します。Actionsの「Run workflow」で`main`を指定して再確認できます。監視処理を変更するPRでは投稿せず、読み取り専用で判定します。

npmに公開された4.1.0より新しいSVGOの正式版を調べます。各候補を一時ディレクトリで`npm install --package-lock-only --ignore-scripts`により解決し、すべての経路で`domutils`が4.1.0以上、`css-what`が8.1.0以上か、対象の依存がなくなった場合を更新候補とします。ローカルでは`node scripts/check-svgo-release.mjs`で投稿せずに確認できます。通信・解決エラーは失敗として記録します。

候補が見つかると、GitHub ActionsのBotが[Issue #41](https://github.com/yugook/CalendarToDo-Website/issues/41)で一度だけリポジトリの所有者にメンションします。通知先は実行時の所有者名から取得します。リポジトリID・所有者IDで対象を限定するため、改名には追従し、フォークや移管先では実行しません。投稿済みの判定にはBotコメント先頭の非表示マーカーを使います。

通知後はAstroの対応範囲とサイトのlockfileを確認し、更新PRのマージ後にDependabotで9件の解消を確認してからIssueを閉じます。クローズ後の定期実行はIssueの状態確認だけで終了します。監視が不要になったらActionsからワークフローを無効にできます。

定期実行は混雑時に遅れることがあります。公開リポジトリで60日間活動がないと自動で無効になるため、必要に応じてActionsから再度有効にします（[GitHubの定期実行仕様](https://docs.github.com/en/actions/reference/workflows-and-actions/events-that-trigger-workflows#schedule)）。

### Dependabot PRを最新化する運用

DependabotのPRでは、GitHubの`Update branch`による`main`のマージや、PRブランチへの手動コミットを避けます。マージコミットもPR内のコミット数に含まれ、コミットが2件以上になると自動マージの対象外になります。PRを`main`へ取り込むときに作られるマージコミットは、この制限とは別です。

Dependabotの自動rebaseは既定で有効です。定期チェックや競合の検出などを契機に最新化しますが、`main`のすべての更新に即座に追従する保証はありません。追加コミットが入ったPRや、作成から30日経過したPRでは、自動rebaseが停止します。詳しくは[GitHubのDependabot PR運用ガイド](https://docs.github.com/en/code-security/how-tos/secure-your-supply-chain/manage-your-dependency-security/manage-dependabot-prs)を確認してください。

最新化を依頼する場合は、次の順で対応します。

1. PRに`@dependabot rebase`とコメントします。
2. 手動変更を理由に拒否された場合は、PRの差分を確認します。保持すべき変更がある場合は別途保存してレビューし、上書きしてよいことを確認してから`@dependabot recreate`を依頼します。`recreate`はPRブランチ上の手動変更を上書きするため、自動では実行しません。
3. 新しいhead SHAについて、PR内のコミット数が1件、署名が`Verified`、`Validate`と`Cloudflare Pages`が成功していることを確認します。その後、`Dependabot auto-merge`のSummaryとPR上の自動マージ状態を確認します。手動rebaseで署名を付け直した場合も、署名とメタデータの検証を再確認します。

`Dependabot auto-merge`のSummaryには、判定対象のhead SHA、結果、理由、次の対応を表示します。対象外のPRは自動マージせず正常終了するため、Actionsの成功表示だけで自動マージが設定されたとは判断しません。「自動マージを要求しました」という結果も、マージ完了とは区別してください。APIやコマンドが失敗した場合は、失敗した実行のSummaryとログを確認します。

### オートマージの初期設定

**初期状態は無効です。** このPRのマージだけではオートマージは有効になりません。次の順で導入します。

1. PR上で`Validate`と`Cloudflare Pages`の成功を確認し、この設定を手動で`main`へマージします。
2. GitHubのSettings → Rules → Rulesetsから既存の`main`ルールを編集します。署名・PR必須・会話解決・削除禁止・force push禁止の設定は維持し、次を追加します。
   - Require status checks to pass: `Validate`（提供元GitHub Actions、App ID `15368`）と`Cloudflare Pages`（提供元Cloudflare Workers and Pages、App ID `85455`）。提供元を`Any source`にせず、各アプリに限定します。
   - Require branches to be up to date before merging: 有効。
3. Settings → General → Pull Requestsで`Allow auto-merge`を有効にします。これはGitHub側で自動マージを許可する設定で、後述のリポジトリ変数とは別に必要です。
4. Settingsのセキュリティ設定でDependency graph、Dependabot alerts、Dependabot security updatesを有効にします。セキュリティ更新は週次の通常更新とは別に処理されます。
5. Settings → Secrets and variables → Actions → Variablesに、リポジトリ変数`DEPENDABOT_AUTO_MERGE_ENABLED`を値`true`で追加します。
6. 最初のDependabotパッチPRで、署名・両チェック・merge commitでのマージを確認します。既存PRを評価し直す場合は、オートマージ用ワークフローを再実行するかPRを再オープンします。

オートマージ用ワークフローは`pull_request_target`で動作し、PRのコードをcheckoutしたり依存をインストールしたりしません。Dependabot作成・同一リポジトリ・`main`向けで、コミットが1件のPRに限定し、Dependabotのコミット署名と更新情報、`package.json` / `package-lock.json`以外を変更していないことを確認します。署名・更新情報の取得に使うアクションは先頭コミットだけを検証するため、コミットが1件であることとhead SHAが一致することを組み合わせ、検証対象をPRの変更全体に一致させます。コミット数が取得できない場合も自動マージしません。さらにGitHub APIで有効なブランチルールを読み、上記の必須チェック・最新ブランチ必須・署名・PR必須を確認できない場合は自動マージしません。

条件を満たすPRだけに、確認したhead SHAを指定して`gh pr merge --auto --merge`を実行します。チェック完了前ならGitHubのオートマージで待機し、完了済みならその時点でマージします。署名・会話解決などのルールを迂回せず、自動承認も行いません。PRの更新時は、このワークフローが以前設定したオートマージを解除してから判定し直します。検証失敗や対象外の更新は手動レビューに残します。

### 停止・問題発生時

リポジトリ変数`DEPENDABOT_AUTO_MERGE_ENABLED`を削除するか`false`にし、**すでに待機中のPRのオートマージもGitHub上で解除**します。変数の変更だけでは既存の待機要求は取り消されません。再実行時には、このワークフローが設定した待機要求も解除します。手動で設定したオートマージは変更しません。

失敗した更新は手動で修正・再検証し、マージ後に問題が見つかった場合は該当するmerge commitのrevert PRを作成します。必須チェックや署名ルールは解除しません。Astroや画像処理の更新では、ビルド成功だけで表示の互換性を判断せず、必要に応じてCloudflareプレビューで日英表示・画像・言語切替を確認します。

## ディレクトリ

- `src/pages`: 言語別のルート
- `src/components`: 日英で共有するページ・サイト部品
- `src/i18n`: 型付きの日本語・英語コンテンツ
- `src/assets/screenshots`: Webサイトで使用する言語別の実画面
- `src/assets/videos`: 開発者のYouTube動画に使用した日英のサムネイル原本
- `assets/branding`: アプリアイコンなどのブランド原本（サイトのビルド対象外）
- `assets/marketing/app-store`: App Store用に加工した原寸素材（サイトのビルド対象外）
- `public/og`: 言語別のOpen Graph画像

## Cloudflare Pages

- Framework preset: `Astro`
- Build command: `npm run build`
- Build output directory: `dist`
- Root directory: `/`
- Node.js version: `26.15.1`（Cloudflare側で`NODE_VERSION`を指定している場合は、同じバージョンに更新）

### セキュリティヘッダー

`public/_headers`をビルド時に`dist/_headers`へコピーし、Cloudflare Pagesの静的レスポンスに適用します。`X-Frame-Options: DENY`で埋め込みを禁止し、`Permissions-Policy`でカメラ・マイク・位置情報へのアクセスを無効にしています。

CSPは`Content-Security-Policy`で強制適用します。許可されていないリソースはブラウザーが遮断します。スクリプトとスタイルは外部ファイルとして出力し、インライン実行の許可は加えていません。

CSPや読み込むリソースを変更するときは、マージ前に以下を確認します。

1. `npm run check`、`npm run build`、`npm run check:dist`、`npm run test:e2e`が成功し、`public/_headers`と`dist/_headers`が一致する。
2. Cloudflareの固定プレビューでトップ・サポート・規約・プライバシーの日英ページ、`/404.html`、`/legal/policy.json`、存在しないパスの最終応答に、意図した`Content-Security-Policy`があることを確認する。
3. ブラウザーのConsoleでCSP違反を確認し、画像・スタイルの表示、言語切替時のセクションとスクロール位置の復元を確認する。Cloudflare側でスクリプトが自動挿入される場合も、ここで影響を確認する。
4. 違反があれば遮断されたリソースと影響を特定する。インライン許可やワイルドカードで一括緩和せず、必要な修正後に再確認する。

現在はCSPレポートの収集先を設定していません。違反はブラウザーで確認し、集中収集が必要になった場合は実際の受信先を用意してから設定を追加します。

App Storeの地域別URLは、`src/config/site.ts`の`APP_STORE_URLS`で管理しています。
YouTubeのリンク先も同じファイルで言語別に管理しています。トップの13秒の紹介動画は`HERO_DEMO_URLS`、開発者欄の2026年の振り返り動画は`DEVELOPER_RECAP_URLS`です。サムネイルはビルド時にWebPに変換し、サイトから配信します。
