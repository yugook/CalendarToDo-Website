# Calendar ToDo Website

Calendar ToDo公式サイトのソースコードです。AstroのMinimal構成を使用した、UIフレームワークを含まない静的サイトです。

- 日本語: `/`
- English: `/en/`

## 必要な環境

- Node.js 26.15.1（`.nvmrc`）
- npm 11系または12系
- Python 3（`npm run test:zap`のフック制御テスト）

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
npm run test:zap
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
- セクション先頭が固定ヘッダーに隠れないこと、復元前にネイティブのアンカー移動を予約しないこと
- 読み込み中の操作で復元を中止し、復元後のキーボード・スクロールバー相当のスクロールを妨げないこと
- `sessionStorage`を利用できない場合のセクション移動
- キーボードでの本文への移動、フッターからの主要ページへの移動
- スクロールに応じた製品画像の読み込み
- 幅320pxでのFAQの開閉とEnter・Spaceキー操作
- 各テスト中の未処理JavaScriptエラー

テストはライトモードと動きを抑える設定で実行します。画像差分比較、ダークモード、実機Safari、Cloudflareのレスポンスヘッダー・CSP適用はこのスイートの検証範囲に含みません。公開環境の確認は後述のCloudflareプレビュー検証で行ってください。

サポートページの復元テストは画面の高さを400pxにし、日英どちらもセクションが画面内に収まらないことを確認します。単なるアンカー移動だけでは通らない構成です。横幅は`innerWidth`ではなく`document.documentElement.clientWidth`と設定した画面幅を基準に検証します。

読書位置を保存できた場合はハッシュなしで言語を切り替え、読み込み完了後に一度だけ位置を復元してから`history.replaceState`でURLへハッシュを追加します。ブラウザーによる遅いアンカー移動を予約せず、復元後はスクロールを補正しません。読み込み中の入力やスクロールは復元を中止します。ストレージを利用できない場合は、通常のアンカー移動にフォールバックします。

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

CIの`Validate`は、`.nvmrc`のNode.jsを使用し、`npm ci`、自動マージ判定のテスト、型チェック、ビルド、生成物の確認、規約契約の異常ケース、配信テスト、Playwrightのブラウザーテストを実行します。ActionsはコミットSHAに固定し、その更新もDependabotで検知します。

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
- `assets/branding`: アプリアイコンなどのブランド原本（サイトのビルド対象外）
- `assets/marketing/app-store`: App Store用に加工した原寸素材（サイトのビルド対象外）
- `public/og`: 言語別のOpen Graph画像

## Cloudflare Pages

- Framework preset: `Astro`
- Build command: `npm run build`
- Build output directory: `dist`
- Root directory: `/`
- Node.js version: `26.15.1`（Cloudflare側で`NODE_VERSION`を指定している場合は、同じバージョンに更新）

### ZAP Baseline（手動実行）

GitHub Actionsの`ZAP Baseline`は、Cloudflare Pagesへデプロイされたサイトを受動検査します。PR・push・定期実行では起動せず、既存の`Validate`やDependabotの必須チェックには追加しません。Full Scan、攻撃ペイロード、Ajax Spider、フォーム送信、Issueの自動作成は使用しません。

対象コミットの40桁SHAを入力すると、GitHub上の成功した`Cloudflare Pages`チェック（Cloudflare App ID `85455`）から、このプロジェクトの固定プレビューURLを取得します。コミットSHA・チェックID・プレビューURLをレポートに記録します。任意URL、本番独自ドメイン、他プロジェクト、更新されるブランチ別エイリアスへの切り替えは行いません。

#### 初回設定：Cloudflare Access

現在のプレビューはCloudflare Accessで保護されています。初回の実環境スキャン前に、次を設定します。

1. Cloudflare Zero TrustのService Tokensで、スキャン専用のサービス認証トークンを作成します。
2. このサイトの固定プレビューURLを保護するAccessアプリに、そのトークンを許可する**Service Auth**ポリシーを追加します。通常のユーザーログイン用ポリシーは維持します。
3. このGitHubリポジトリのSettings → Secrets and variables → Actionsで、次のRepository secretsを登録します。
   - `CF_ACCESS_CLIENT_ID`: Client ID
   - `CF_ACCESS_CLIENT_SECRET`: Client Secret
4. トークンの期限切れ・更新時には、Accessの設定とGitHub Secretsを更新します。値をコード、Issue、PR本文へ記載しません。

詳細は[Cloudflareのサービス認証手順](https://developers.cloudflare.com/cloudflare-one/access-controls/service-credentials/service-tokens/)を参照してください。Cloudflare APIトークンは不要です。サービス認証ヘッダーは、検査対象の固定プレビューに限定して付与します。認証失敗のリダイレクトやログイン画面をサイトの検査成功として扱いません。Accessで保護されていない環境では両Secretを省略できますが、片方だけの設定は拒否します。

#### 実行・結果の確認

新しい手動ワークフローは、GitHubの仕様上`main`へマージされた後に利用できます。

1. 検査したいコミットの`Cloudflare Pages`チェックが成功していることを確認し、その**コミットの40桁SHA**を取得します。
2. Actions → `ZAP Baseline` → Run workflowで、ワークフローのブランチに`main`を選び、`commit_sha`を入力します。CLIからも実行できます。

   ```sh
   gh workflow run zap-baseline.yml --ref main -f commit_sha='40桁のコミットSHAに置き換える'
   ```

3. 実行のSummaryと`zap-baseline-<run ID>-<attempt>`アーティファクトを確認します。検査と集計が完了した場合のみ、HTML・JSONレポート、検査対象の情報、必須URLの到達結果、訪問URL一覧、終了コードを7日間保存します。保存対象にAccessのClient IDまたはClient Secretの平文が含まれる場合は失敗とし、アップロードしません。ZAPのセッションや認証ヘッダーを含む生の通信履歴はアップロードしません。

日英8ページ、`/legal/policy.json`、`/404.html`、存在しないパスの11 URLを、ZAP経由で明示的に取得してからクロールします。通常ページ・JSONはHTTP 200、存在しないパスはHTTP 404を確認し、HTML本文やJSONの内容も確認します。`/404.html`などの正規化リダイレクトは同じプレビュー内だけ許可します。クロールは1分、ZAPの起動・受動解析待ちはそれぞれ最大5分、ワークフロー全体は15分に制限します。

初期段階では全ルールを既定のWARNとして扱い、警告のみの終了コード`2`はレポートを残して成功にします。終了コード`0`でも、必須URLの未取得、認証・通信失敗、受動解析の未完了、範囲外の訪問、レポート欠落は失敗です。その他の終了コードも失敗にします。警告の重要度・対応方針を確認してから、FAIL条件や定期実行、必須チェックへの追加を別途判断します。

ZAPは`2.17.0`の公式イメージをダイジェストに固定し、`-silent`で起動時のアドオン自動更新を止め、イメージ同梱の検査ルールを使用します。更新時はワークフローのバージョンとダイジェストを合わせて変更し、ローカルの`npm run test:zap`と、認証設定済みプレビューへの手動スキャンを確認してください。`test:zap`は対象選択・認証失敗・取得漏れ・終了コード・フックの制御を外部通信なしで検証します。実際のZAPやCloudflare配信の検証とは区別します。

プレビューの結果は本番独自ドメインのHSTSなどを保証しません。また、CSP Report-Onlyの検出だけでは強制適用やブラウザー表示の互換性は確認できません。公開環境のヘッダー確認と、次のCSP移行手順も併用します。Baselineの範囲と終了コードは[ZAP公式仕様](https://www.zaproxy.org/docs/docker/baseline-scan/)を参照してください。

### セキュリティヘッダー

`public/_headers`をビルド時に`dist/_headers`へコピーし、Cloudflare Pagesの静的レスポンスに適用します。`X-Frame-Options: DENY`で埋め込みを禁止し、`Permissions-Policy`でカメラ・マイク・位置情報へのアクセスを無効にしています。

CSPは`Content-Security-Policy-Report-Only`で導入しています。この段階では違反を報告するだけで、コンテンツの読み込みは遮断しません。スクリプトとスタイルは外部ファイルとして出力し、インライン実行の許可は加えていません。

Cloudflareのプレビュー環境で、次を確認してから強制適用へ進めます。Astroの開発・プレビューサーバーでは`_headers`が適用されないため、ビルド成功だけでは公開ヘッダーの検証になりません。

1. `npm run check`と`npm run build`が成功し、`public/_headers`と`dist/_headers`が一致する。
2. プレビューURLのトップ・サポート・規約・プライバシーの日英ページ、`/404.html`、`/legal/policy.json`、存在しないパスの応答ヘッダーを確認する。
3. ブラウザーのConsoleでCSP違反を確認し、画像・スタイルの表示、言語切替時のセクションとスクロール位置の復元を確認する。Cloudflare側でスクリプトが自動挿入される場合も、ここで影響を確認する。
4. 必要な修正と確認が完了したら、`_headers`のヘッダー名を`Content-Security-Policy`に変更し、同じ項目を再確認する。

現在はCSPレポートの収集先を設定していません。違反はブラウザーで確認し、集中収集が必要になった場合は実際の受信先を用意してから設定を追加します。

App Storeの地域別URLは、`src/config/site.ts`の`APP_STORE_URLS`で管理しています。
