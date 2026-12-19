import SwiftUI
import WebKit
import UIKit
import CryptoKit

/// Hosts the Pullsheet web app in a WKWebView.
/// - Page pinch-zoom is switched off (the app does its own zoom on the drawing).
/// - A small bridge gives the page a "downloads" feature: files it saves open the
///   iOS share sheet (Save to Files, AirDrop, Mail, Print...).
struct PullsheetWebView: UIViewControllerRepresentable {

    func makeCoordinator() -> Coordinator { Coordinator() }

    func makeUIViewController(context: Context) -> WebHostController {
        let vc = WebHostController()
        vc.web = makeWeb(context: context)
        return vc
    }

    func updateUIViewController(_ uiViewController: WebHostController, context: Context) {}

    private func makeWeb(context: Context) -> WKWebView {
        let config = WKWebViewConfiguration()
        config.allowsInlineMediaPlayback = true

        let controller = WKUserContentController()
        controller.add(context.coordinator, name: "save")
        controller.add(context.coordinator, name: "update")
        controller.addUserScript(
            WKUserScript(source: bridgeScript, injectionTime: .atDocumentStart, forMainFrameOnly: true)
        )
        config.userContentController = controller

        let web = KeyWebView(frame: .zero, configuration: config)
        web.uiDelegate = context.coordinator
        web.backgroundColor = UIColor(red: 0.11, green: 0.145, blue: 0.19, alpha: 1)
        web.isOpaque = false
        web.scrollView.bounces = false
        web.scrollView.alwaysBounceVertical = false
        web.scrollView.alwaysBounceHorizontal = false
        web.scrollView.contentInsetAdjustmentBehavior = .never
        web.scrollView.minimumZoomScale = 1
        web.scrollView.maximumZoomScale = 1
        // The web view never zooms itself, so menus and bars stay a fixed size.
        web.scrollView.pinchGestureRecognizer?.isEnabled = false
        web.allowsBackForwardNavigationGestures = false
        if #available(iOS 16.4, *) { web.isInspectable = true }
        context.coordinator.web = web

        loadApp(into: web)
        return web
    }

    /// Writes the page to a stable folder and opens it from there, so the browser
    /// storage (projects, takeoffs, files) keeps the same address between launches.
    /// Uses a downloaded update when it is newer than the copy built into the app.
    private func loadApp(into web: WKWebView) {
        let fm = FileManager.default
        guard let base = fm.urls(for: .applicationSupportDirectory, in: .userDomainMask).first else { return }
        let dir = base.appendingPathComponent("web", isDirectory: true)
        try? fm.createDirectory(at: dir, withIntermediateDirectories: true)
        let file = dir.appendingPathComponent("index.html")
        let update = dir.appendingPathComponent("update.html")
        var page = Data(base64Encoded: embeddedPageBase64, options: .ignoreUnknownCharacters) ?? Data()
        if !AppUpdater.disabled, let newer = try? Data(contentsOf: update),
           let sig = try? String(contentsOf: dir.appendingPathComponent("update.sig"), encoding: .utf8),
           AppUpdater.verify(newer, signature: sig),
           AppUpdater.build(of: newer) > AppUpdater.build(of: page) {
            page = newer
        }
        try? page.write(to: file, options: .atomic)
        web.loadFileURL(file, allowingReadAccessTo: dir)
        if !AppUpdater.disabled { AppUpdater.start(loaded: AppUpdater.build(of: page), page: file, update: update, web: web) }
    }

    // MARK: - Page script: gives the page window.claude.use("downloads")

    private var bridgeScript: String {
        #"""
        window.claude = {
          use: async function (name) {
            if (name !== "downloads") return null;
            return {
              save: function (req) {
                return new Promise(function (resolve, reject) {
                  function send(b64) {
                    window.webkit.messageHandlers.save.postMessage({ filename: req.filename, data: b64 });
                    resolve({ status: "saved" });
                  }
                  var d = req.data;
                  if (typeof d === "string") {
                    var bytes = new TextEncoder().encode(d), s = "";
                    for (var i = 0; i < bytes.length; i += 8192) {
                      s += String.fromCharCode.apply(null, bytes.subarray(i, i + 8192));
                    }
                    send(btoa(s));
                  } else {
                    var blob = d instanceof Blob ? d : new Blob([d]);
                    var fr = new FileReader();
                    fr.onload = function () { send(String(fr.result).split(",")[1] || ""); };
                    fr.onerror = function () { reject({ code: "bad_request", message: "Could not read the file." }); };
                    fr.readAsDataURL(blob);
                  }
                });
              }
            };
          }
        };
        """#
    }

    // MARK: - Coordinator

    final class Coordinator: NSObject, WKScriptMessageHandler, WKUIDelegate {
        weak var web: WKWebView?

        func userContentController(_ userContentController: WKUserContentController,
                                   didReceive message: WKScriptMessage) {
            // "Check for updates" button in About and updates
            if message.name == "update" {
                AppUpdater.check(force: true) { [weak self] status, build in
                    self?.web?.evaluateJavaScript("window.psUpdateResult && window.psUpdateResult('\(status)','\(build)')", completionHandler: nil)
                }
                return
            }
            guard message.name == "save",
                  let body = message.body as? [String: Any],
                  let name = body["filename"] as? String,
                  let b64 = body["data"] as? String,
                  let data = Data(base64Encoded: b64) else { return }
            let cleaned = name.replacingOccurrences(of: "/", with: "-")
                              .replacingOccurrences(of: ":", with: "-")
            let url = FileManager.default.temporaryDirectory.appendingPathComponent(cleaned)
            do { try data.write(to: url, options: .atomic) } catch { return }
            DispatchQueue.main.async { self.share(url) }
        }

        private func share(_ url: URL) {
            let scene = UIApplication.shared.connectedScenes
                .compactMap { $0 as? UIWindowScene }
                .first(where: { $0.activationState == .foregroundActive }) ??
                UIApplication.shared.connectedScenes.compactMap { $0 as? UIWindowScene }.first
            guard var top = scene?.windows.first(where: { $0.isKeyWindow })?.rootViewController
                    ?? scene?.windows.first?.rootViewController else { return }
            while let next = top.presentedViewController { top = next }
            let sheet = UIActivityViewController(activityItems: [url], applicationActivities: nil)
            if let pop = sheet.popoverPresentationController {
                pop.sourceView = top.view
                pop.sourceRect = CGRect(x: top.view.bounds.midX, y: top.view.bounds.midY, width: 1, height: 1)
                pop.permittedArrowDirections = []
            }
            top.present(sheet, animated: true)
        }

        // Safety net: the page avoids alert/confirm, but if one appears, show it.
        func webView(_ webView: WKWebView,
                     runJavaScriptAlertPanelWithMessage message: String,
                     initiatedByFrame frame: WKFrameInfo,
                     completionHandler: @escaping () -> Void) {
            let a = UIAlertController(title: nil, message: message, preferredStyle: .alert)
            a.addAction(UIAlertAction(title: "OK", style: .default) { _ in completionHandler() })
            present(a)
        }

        func webView(_ webView: WKWebView,
                     runJavaScriptConfirmPanelWithMessage message: String,
                     initiatedByFrame frame: WKFrameInfo,
                     completionHandler: @escaping (Bool) -> Void) {
            let a = UIAlertController(title: nil, message: message, preferredStyle: .alert)
            a.addAction(UIAlertAction(title: "Cancel", style: .cancel) { _ in completionHandler(false) })
            a.addAction(UIAlertAction(title: "OK", style: .default) { _ in completionHandler(true) })
            present(a)
        }

        // Links that open a new window (like Home Depot lookups) open in Safari.
        func webView(_ webView: WKWebView,
                     createWebViewWith configuration: WKWebViewConfiguration,
                     for navigationAction: WKNavigationAction,
                     windowFeatures: WKWindowFeatures) -> WKWebView? {
            if let url = navigationAction.request.url,
               let scheme = url.scheme?.lowercased(),
               scheme == "http" || scheme == "https" {
                UIApplication.shared.open(url)
            }
            return nil
        }

        private func present(_ vc: UIViewController) {
            guard var top = UIApplication.shared.connectedScenes
                .compactMap({ $0 as? UIWindowScene })
                .flatMap({ $0.windows })
                .first(where: { $0.isKeyWindow })?.rootViewController else { return }
            while let next = top.presentedViewController { top = next }
            top.present(vc, animated: true)
        }
    }
}


/// A web view that is happy to take the hardware keyboard.
final class KeyWebView: WKWebView {
    override var canBecomeFirstResponder: Bool { true }
}

/// Plain UIKit host, so the web view sits in a normal responder chain
/// (hardware keyboard, Tab, shortcuts) instead of being buried in SwiftUI.
final class WebHostController: UIViewController, UIGestureRecognizerDelegate {
    var web: WKWebView?
    override var canBecomeFirstResponder: Bool { true }

    override func viewDidLoad() {
        super.viewDidLoad()
        view.backgroundColor = UIColor(red: 0.11, green: 0.145, blue: 0.19, alpha: 1)
        guard let web = web else { return }
        web.translatesAutoresizingMaskIntoConstraints = false
        view.addSubview(web)
        NSLayoutConstraint.activate([
            web.leadingAnchor.constraint(equalTo: view.leadingAnchor),
            web.trailingAnchor.constraint(equalTo: view.trailingAnchor),
            web.topAnchor.constraint(equalTo: view.topAnchor),
            web.bottomAnchor.constraint(equalTo: view.keyboardLayoutGuide.topAnchor)
        ])
    }

    // MARK: - Hardware keyboard fallback
    // If the web view does not receive typed keys on its own, these shortcuts catch
    // them further up the responder chain and hand them to the page, which inserts
    // them only when it did not already get the real key.

    override var keyCommands: [UIKeyCommand]? { WebHostController.keyCmds }

    private static let shiftMap: [Character: String] = [
        "1": "!", "2": "@", "3": "#", "4": "$", "5": "%", "6": "^", "7": "&", "8": "*", "9": "(", "0": ")",
        "-": "_", "=": "+", "[": "{", "]": "}", "\\": "|", ";": ":", "'": "\"", ",": "<", ".": ">", "/": "?", "`": "~"
    ]

    private static let keyCmds: [UIKeyCommand] = {
        var out: [UIKeyCommand] = []
        let sel = #selector(WebHostController.typed(_:))
        for c in "abcdefghijklmnopqrstuvwxyz0123456789 `-=[]\\;',./" {
            out.append(UIKeyCommand(input: String(c), modifierFlags: [], action: sel))
            out.append(UIKeyCommand(input: String(c), modifierFlags: .shift, action: sel))
        }
        let specials = [UIKeyCommand.inputDelete, "\r", "\t", UIKeyCommand.inputEscape,
                        UIKeyCommand.inputLeftArrow, UIKeyCommand.inputRightArrow,
                        UIKeyCommand.inputUpArrow, UIKeyCommand.inputDownArrow]
        for sp in specials { out.append(UIKeyCommand(input: sp, modifierFlags: [], action: sel)) }
        return out
    }()

    @objc func typed(_ cmd: UIKeyCommand) {
        guard let input = cmd.input else { return }
        var key = input
        switch input {
        case UIKeyCommand.inputDelete: key = "Backspace"
        case "\r": key = "Enter"
        case "\t": key = "Tab"
        case UIKeyCommand.inputEscape: key = "Escape"
        case UIKeyCommand.inputLeftArrow: key = "ArrowLeft"
        case UIKeyCommand.inputRightArrow: key = "ArrowRight"
        case UIKeyCommand.inputUpArrow: key = "ArrowUp"
        case UIKeyCommand.inputDownArrow: key = "ArrowDown"
        default:
            if cmd.modifierFlags.contains(.shift), let ch = input.first {
                key = WebHostController.shiftMap[ch] ?? input.uppercased()
            }
        }
        guard let data = try? JSONSerialization.data(withJSONObject: key, options: [.fragmentsAllowed]),
              let lit = String(data: data, encoding: .utf8) else { return }
        web?.evaluateJavaScript("window.__nativeKey && window.__nativeKey(\(lit))", completionHandler: nil)
    }

    // Trackpad pinch: zoom only the drawing, by telling the page.
    private var pinchRecognizer: UIPinchGestureRecognizer?

    override func viewDidLayoutSubviews() {
        super.viewDidLayoutSubviews()
        guard pinchRecognizer == nil, let web = web else { return }
        let pinch = UIPinchGestureRecognizer(target: self, action: #selector(pinched(_:)))
        pinch.delegate = self
        pinch.cancelsTouchesInView = false
        web.addGestureRecognizer(pinch)
        pinchRecognizer = pinch
    }

    @objc func pinched(_ g: UIPinchGestureRecognizer) {
        // Finger pinches are handled by the page itself; this is for the trackpad (no touches).
        guard g.numberOfTouches == 0, let web = web else { return }
        let p = g.location(in: web)
        let state: String
        switch g.state {
        case .began: state = "begin"
        case .changed: state = "change"
        default: return
        }
        web.evaluateJavaScript("window.__nativePinch && window.__nativePinch('\(state)', \(g.scale), \(p.x), \(p.y))", completionHandler: nil)
    }

    override func viewDidAppear(_ animated: Bool) {
        super.viewDidAppear(animated)
        _ = web?.becomeFirstResponder()
    }
}

extension WebHostController {
    func gestureRecognizer(_ g: UIGestureRecognizer,
                           shouldRecognizeSimultaneouslyWith other: UIGestureRecognizer) -> Bool { true }
}


/// Looks for a newer Pullsheet page on GitHub. When one is found it is saved,
/// and the page shows a "Tap to load" bar. With no internet nothing changes.
/// Checks when the app starts, every time it comes back to the screen
/// (at most every 15 minutes), every 30 minutes while open, and when the
/// person taps "Check for updates" in About and updates.
enum AppUpdater {
    /// TEST COPY: never checks GitHub, so the live Pullsheet app and its updates are untouched.
    static let disabled = true
    static let source = URL(string: "https://raw.githubusercontent.com/joemorgan139-hub/Pullsheet/main/app/index.html")!

    // State, touched only on the main thread.
    static var loaded = ""        // build showing in the web view
    static var downloaded = ""    // newest signed build saved on this iPad
    static var lastCheck = Date.distantPast
    static var busy = false
    static var pageURL: URL?
    static var updateURL: URL?
    static weak var web: WKWebView?
    static var timer: Timer?
    static var observer: NSObjectProtocol?

    /// Called once when the page is first loaded.
    static func start(loaded build: String, page: URL, update: URL, web view: WKWebView) {
        loaded = build
        pageURL = page
        updateURL = update
        web = view
        if observer == nil {
            observer = NotificationCenter.default.addObserver(
                forName: UIApplication.didBecomeActiveNotification, object: nil, queue: .main) { _ in
                AppUpdater.check(force: false)
            }
        }
        if timer == nil {
            timer = Timer.scheduledTimer(withTimeInterval: 30 * 60, repeats: true) { _ in
                if UIApplication.shared.applicationState == .active { AppUpdater.check(force: true) }
            }
        }
        check(force: true)
    }

    /// reply(status, build): status is ready, same, offline, unsigned, busy or error.
    static func check(force: Bool, reply: ((String, String) -> Void)? = nil) {
        if disabled { reply?("test", ""); return }
        if busy { reply?("busy", ""); return }
        if !force && Date().timeIntervalSince(lastCheck) < 15 * 60 { return }
        guard let page = pageURL, let update = updateURL else { reply?("error", ""); return }
        busy = true
        lastCheck = Date()
        let have = max(loaded, downloaded)
        DispatchQueue.global(qos: .utility).async {
            let (status, build) = AppUpdater.fetchNewer(than: have, page: page, update: update)
            DispatchQueue.main.async {
                AppUpdater.busy = false
                if status == "new" { AppUpdater.downloaded = build }
                let saved = AppUpdater.downloaded
                if (status == "new" || status == "same") && saved > AppUpdater.loaded {
                    AppUpdater.web?.evaluateJavaScript("window.psUpdateReady && window.psUpdateReady('\(saved)')", completionHandler: nil)
                    reply?("ready", saved)
                } else {
                    reply?(status, build)
                }
            }
        }
    }

    /// Runs on a background queue. Downloads and saves the page when GitHub has
    /// a newer, correctly signed build.
    static func fetchNewer(than have: String, page: URL, update: URL) -> (String, String) {
        let stamp = String(Int(Date().timeIntervalSince1970))
        var req = URLRequest(url: URL(string: source.absoluteString + "?t=" + stamp)!,
                             cachePolicy: .reloadIgnoringLocalCacheData, timeoutInterval: 30)
        req.setValue("no-cache", forHTTPHeaderField: "Cache-Control")
        guard let data = try? syncGet(req) else { return ("offline", "") }
        let head = String(decoding: data.prefix(2000), as: UTF8.self)
        guard data.count > 100_000, head.contains("<html") else { return ("error", "") }
        let remote = build(of: data)
        guard !remote.isEmpty else { return ("error", "") }
        guard remote > have else { return ("same", remote) }
        var sreq = URLRequest(url: URL(string: source.absoluteString + ".sig?t=" + stamp)!,
                              cachePolicy: .reloadIgnoringLocalCacheData, timeoutInterval: 30)
        sreq.setValue("no-cache", forHTTPHeaderField: "Cache-Control")
        guard let sdata = try? syncGet(sreq), let sig = String(data: sdata, encoding: .utf8) else { return ("offline", "") }
        guard verify(data, signature: sig) else { return ("unsigned", remote) }
        do {
            try data.write(to: update, options: .atomic)
            try sig.write(to: update.deletingLastPathComponent().appendingPathComponent("update.sig"), atomically: true, encoding: .utf8)
            try data.write(to: page, options: .atomic)
        } catch { return ("error", "") }
        return ("new", remote)
    }

    /// Small blocking fetch, used only on the background update queue.
    static func syncGet(_ req: URLRequest) throws -> Data {
        let sem = DispatchSemaphore(value: 0)
        var out: Data?
        URLSession.shared.dataTask(with: req) { d, r, _ in
            if let h = r as? HTTPURLResponse, h.statusCode == 200 { out = d }
            sem.signal()
        }.resume()
        _ = sem.wait(timeout: .now() + 30)
        guard let d = out else { throw URLError(.badServerResponse) }
        return d
    }

    /// The build tag in a page, e.g. "2026-12-12r". Empty when none is found.
    static func build(of data: Data) -> String {
        let text = String(decoding: data, as: UTF8.self)
        guard let start = text.range(of: "dbg('build ") else { return "" }
        var tag = ""
        for ch in text[start.upperBound...] {
            if ch.isNumber || ch == "-" || (ch.isLetter && ch.isLowercase) { tag.append(ch) } else { break }
            if tag.count > 40 { break }
        }
        // keep the date and its letter(s): 2026-12-12r-update -> 2026-12-12r
        let parts = tag.split(separator: "-")
        if parts.count >= 3 { return String(parts[0]) + "-" + String(parts[1]) + "-" + String(parts[2]) }
        return tag
    }

    /// Pullsheet's public key. Updates must be signed with the matching private key
    /// (ECDSA P-256, SHA-256), or they are ignored.
    static let publicKey = "BHCgJfRdaRgdsiftNjHLXb4sTX79ReC6y/BHAFHpJBsH9qZFpRfQryLrfEobWEDzE7AvqQ+7vOmi9ftUGv599fk="

    static func verify(_ data: Data, signature: String) -> Bool {
        guard let keyData = Data(base64Encoded: publicKey),
              let key = try? P256.Signing.PublicKey(x963Representation: keyData),
              let sigData = Data(base64Encoded: signature.trimmingCharacters(in: .whitespacesAndNewlines)),
              let sig = try? P256.Signing.ECDSASignature(rawRepresentation: sigData) else { return false }
        return key.isValidSignature(sig, for: data)
    }
}
