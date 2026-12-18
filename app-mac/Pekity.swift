// A Pekity como app de Mac: abre o servidor local e mostra-o numa janela própria.
// A app para descarregar leva tudo dentro (Node, o código e o navegador das análises): app-mac/empacotar.sh
// A app de quem desenvolve usa a pasta do projeto: app-mac/construir.sh
import AppKit
import UniformTypeIdentifiers
import WebKit

let info = Bundle.main.infoDictionary ?? [:]
let ambiente = ProcessInfo.processInfo.environment
let recursos = Bundle.main.resourceURL ?? Bundle.main.bundleURL
/// Na app para descarregar, o código vem dentro da própria app.
let embutida = ambiente["PEKITY_PASTA"] == nil && FileManager.default.fileExists(atPath: recursos.appendingPathComponent("app/servidor/index.js").path)
let pasta = embutida ? recursos.appendingPathComponent("app") : URL(fileURLWithPath: ambiente["PEKITY_PASTA"] ?? (info["PekityPasta"] as? String ?? ""))
/// Os dados ficam fora da app, para sobreviverem a cada atualização.
let dados = FileManager.default.urls(for: .applicationSupportDirectory, in: .userDomainMask)[0].appendingPathComponent("Pekity")
let porta = Int(ambiente["PEKITY_PORTA"] ?? "") ?? 4173
let inicio = URL(string: "http://127.0.0.1:\(porta)/")!
let registo = FileManager.default.homeDirectoryForCurrentUser.appendingPathComponent("Library/Logs/Pekity.log")
let ameixa = NSColor(srgbRed: 0x3b / 255, green: 0x17 / 255, blue: 0x30 / 255, alpha: 1)
let fundo = NSColor(srgbRed: 0xf4 / 255, green: 0xec / 255, blue: 0xf3 / 255, alpha: 1)

// ---------------------------------------------------------------- servidor
final class Servidor {
  private var processo: Process?
  /// Só fecha o servidor se foi a app que o abriu (pode já estar aberto pelo "Abrir Pekity.command").
  var proprio: Bool { processo != nil }

  static func responde() async -> Bool {
    var pedido = URLRequest(url: inicio.appendingPathComponent("api/estado")); pedido.timeoutInterval = 1
    guard let (_, r) = try? await URLSession.shared.data(for: pedido) else { return false }
    return (r as? HTTPURLResponse)?.statusCode == 200
  }

  private func node() -> String? {
    var opcoes = [embutida ? recursos.appendingPathComponent("node").path : nil, ambiente["PEKITY_NODE"], info["PekityNode"] as? String].compactMap { $0 }
    let casa = FileManager.default.homeDirectoryForCurrentUser.path
    opcoes += ["\(casa)/.local/bin/node", "/opt/homebrew/bin/node", "/usr/local/bin/node"]
    if let certo = opcoes.first(where: { FileManager.default.isExecutableFile(atPath: $0) }) { return certo }
    // Último recurso: perguntar ao terminal, que conhece o PATH da utilizadora.
    let p = Process(); p.executableURL = URL(fileURLWithPath: "/bin/zsh"); p.arguments = ["-lc", "command -v node"]
    let saida = Pipe(); p.standardOutput = saida; p.standardError = FileHandle.nullDevice
    try? p.run(); p.waitUntilExit()
    let caminho = String(data: saida.fileHandleForReading.readDataToEndOfFile(), encoding: .utf8)?.trimmingCharacters(in: .whitespacesAndNewlines) ?? ""
    return caminho.isEmpty ? nil : caminho
  }

  /// Devolve nil quando está pronto, ou o texto do problema.
  func abrir() async -> String? {
    if await Servidor.responde() { return nil }
    guard FileManager.default.fileExists(atPath: pasta.appendingPathComponent("servidor/index.js").path) else {
      return "Não encontrei a pasta da Pekity em \(pasta.path). Se a mudou de sítio, construa a app de novo com app-mac/construir.sh."
    }
    guard let node = node() else { return "Falta o Node.js (versão 22 ou mais recente). Instale-o em nodejs.org e abra a Pekity de novo." }
    FileManager.default.createFile(atPath: registo.path, contents: nil)
    let saida = try? FileHandle(forWritingTo: registo)
    let p = Process()
    p.executableURL = URL(fileURLWithPath: node); p.arguments = ["--no-warnings", "servidor/index.js"]; p.currentDirectoryURL = pasta
    var env = ambiente; env["PORT"] = String(porta)
    if env["PEKITY_DADOS"] == nil && env["ANGARIA_DADOS"] == nil {
      try? FileManager.default.createDirectory(at: dados, withIntermediateDirectories: true); env["PEKITY_DADOS"] = dados.path
    }
    let navegador = recursos.appendingPathComponent("navegador")
    if embutida && FileManager.default.fileExists(atPath: navegador.path) { env["PLAYWRIGHT_BROWSERS_PATH"] = navegador.path }
    env["PATH"] = ([URL(fileURLWithPath: node).deletingLastPathComponent().path, env["PATH"] ?? "/usr/bin:/bin"]).joined(separator: ":")
    p.environment = env; p.standardOutput = saida; p.standardError = saida
    do { try p.run() } catch { return "Não foi possível abrir o servidor: \(error.localizedDescription)" }
    processo = p
    for _ in 0..<100 {
      if await Servidor.responde() { return nil }
      if !p.isRunning { processo = nil; return "O servidor fechou-se ao abrir.\n\n" + ultimasLinhas() }
      try? await Task.sleep(nanoseconds: 150_000_000)
    }
    return "O servidor está a demorar demasiado a abrir.\n\n" + ultimasLinhas()
  }

  private func ultimasLinhas() -> String {
    let t = (try? String(contentsOf: registo, encoding: .utf8)) ?? ""
    return t.split(separator: "\n").suffix(8).joined(separator: "\n")
  }

  /// Fecha com calma: o servidor ainda fecha o navegador das análises e a base de dados.
  func fechar(_ depois: @escaping () -> Void) {
    guard let p = processo, p.isRunning else { depois(); return }
    p.terminationHandler = { _ in DispatchQueue.main.async(execute: depois) }
    p.terminate()
    DispatchQueue.main.asyncAfter(deadline: .now() + 4) { if p.isRunning { kill(p.processIdentifier, SIGKILL) } }
  }
}

// ---------------------------------------------------------------- barra de título
/// Faixa transparente no topo: arrasta a janela e, com duplo clique, faz o que o Mac estiver configurado para fazer.
final class Pega: NSView {
  override var mouseDownCanMoveWindow: Bool { true }
  override func mouseDown(with e: NSEvent) {
    guard let w = window else { return }
    if e.clickCount == 2 {
      let accao = UserDefaults.standard.string(forKey: "AppleActionOnDoubleClick") ?? "Maximize"
      if accao == "Minimize" { w.miniaturize(nil) } else if accao != "None" { w.zoom(nil) }
    } else { w.performDrag(with: e) }
  }
}

// ---------------------------------------------------------------- app
final class App: NSObject, NSApplicationDelegate, NSWindowDelegate, WKNavigationDelegate, WKUIDelegate, WKDownloadDelegate, WKScriptMessageHandlerWithReply {
  let servidor = Servidor()
  var janela: NSWindow!
  var web: WKWebView!
  var aFechar = false

  func applicationDidFinishLaunching(_ n: Notification) {
    menus()
    let config = WKWebViewConfiguration()
    config.applicationNameForUserAgent = "PekityMac"
    config.userContentController.addUserScript(WKUserScript(source: "document.documentElement.classList.add('app-mac')", injectionTime: .atDocumentStart, forMainFrameOnly: true))
    config.preferences.javaScriptCanOpenWindowsAutomatically = false
    config.userContentController.addScriptMessageHandler(self, contentWorld: .page, name: "copiar")
    #if TESTE
    Teste.preparar(config)
    #endif
    web = WKWebView(frame: .zero, configuration: config)
    web.navigationDelegate = self; web.uiDelegate = self
    web.allowsBackForwardNavigationGestures = false; web.allowsMagnification = true
    web.underPageBackgroundColor = fundo
    if #available(macOS 13.3, *) { web.isInspectable = true }
    if let z = UserDefaults.standard.object(forKey: "zoom") as? Double { web.pageZoom = z }

    let ecra = NSScreen.main?.visibleFrame ?? NSRect(x: 0, y: 0, width: 1440, height: 900)
    let tam = NSSize(width: min(1440, ecra.width - 80), height: min(920, ecra.height - 60))
    janela = NSWindow(contentRect: NSRect(origin: .zero, size: tam), styleMask: [.titled, .closable, .miniaturizable, .resizable, .fullSizeContentView], backing: .buffered, defer: false)
    janela.title = "pekity"; janela.titleVisibility = .hidden; janela.titlebarAppearsTransparent = true
    janela.backgroundColor = fundo; janela.minSize = NSSize(width: 960, height: 620); janela.delegate = self
    janela.isReleasedWhenClosed = false; janela.center(); janela.setFrameAutosaveName("Janela da Pekity")
    let conteudo = NSView(); janela.contentView = conteudo
    web.frame = conteudo.bounds; web.autoresizingMask = [.width, .height]; conteudo.addSubview(web)
    let pega = Pega(frame: NSRect(x: 0, y: conteudo.bounds.height - 28, width: conteudo.bounds.width, height: 28))
    pega.autoresizingMask = [.width, .minYMargin]; conteudo.addSubview(pega)
    #if TESTE
    Teste.janela(janela)
    #else
    janela.makeKeyAndOrderFront(nil)
    #endif
    NSApp.activate(ignoringOtherApps: true)

    Task { @MainActor in
      if let erro = await servidor.abrir() { mostrarErro(erro) } else { web.load(URLRequest(url: inicio)) }
    }
  }

  func mostrarErro(_ texto: String) {
    let t = texto.replacingOccurrences(of: "&", with: "&amp;").replacingOccurrences(of: "<", with: "&lt;")
    web.loadHTMLString("""
    <meta charset="utf-8"><body style="margin:0;height:100vh;display:grid;place-content:center;background:#f4ecf3;color:#2a1425;font:16px/1.5 -apple-system,sans-serif;padding:40px">
    <h1 style="font-size:24px;margin:0 0 12px">Não foi possível abrir a Pekity</h1><p style="white-space:pre-wrap;max-width:60ch;margin:0">\(t)</p>
    <p style="color:#6d5266;margin-top:18px">O registo completo está em ~/Library/Logs/Pekity.log.</p></body>
    """, baseURL: nil)
  }

  func applicationShouldTerminateAfterLastWindowClosed(_ s: NSApplication) -> Bool { !aFechar }
  func applicationShouldTerminate(_ s: NSApplication) -> NSApplication.TerminateReply {
    if aFechar { return .terminateNow }
    // Primeiro a página grava o que ainda está a ser escrito, depois fecha-se o servidor, e só então a app.
    // (Não se usa .terminateLater: nesse modo a janela deixa de receber respostas da página.)
    aFechar = true; janela.orderOut(nil)
    web.evaluateJavaScript("dispatchEvent(new Event('pagehide'))") { _, _ in
      DispatchQueue.main.asyncAfter(deadline: .now() + 0.3) { self.servidor.fechar { NSApp.terminate(nil) } }
    }
    DispatchQueue.main.asyncAfter(deadline: .now() + 6) { NSApp.terminate(nil) }
    return .terminateCancel
  }

  // ---- copiar para o Mac (texto da mensagem ou imagem de um erro)
  func userContentController(_ u: WKUserContentController, didReceive m: WKScriptMessage, replyHandler: @escaping @MainActor @Sendable (Any?, String?) -> Void) {
    let d = m.body as? [String: Any] ?? [:]; let quadro = NSPasteboard.general
    if let t = d["texto"] as? String { quadro.clearContents(); quadro.setString(t, forType: .string); replyHandler(true, nil) }
    else if let b = d["png"] as? String, let dados = Data(base64Encoded: b), let img = NSImage(data: dados) { quadro.clearContents(); quadro.writeObjects([img]); replyHandler(true, nil) }
    else { replyHandler(nil, "Nada para copiar.") }
  }

  // ---- ligações: o que é da Pekity fica na janela, o resto abre no navegador ou no Mail
  private func eDaPekity(_ u: URL?) -> Bool {
    guard let u else { return true }
    if ["about", "blob", "data"].contains(u.scheme ?? "") { return true }
    return ["127.0.0.1", "localhost"].contains(u.host ?? "") && (u.port ?? 80) == porta
  }
  func webView(_ w: WKWebView, decidePolicyFor a: WKNavigationAction, decisionHandler: @escaping @MainActor (WKNavigationActionPolicy) -> Void) {
    if a.shouldPerformDownload { decisionHandler(.download); return }
    if !eDaPekity(a.request.url) { if let u = a.request.url { NSWorkspace.shared.open(u) }; decisionHandler(.cancel); return }
    decisionHandler(.allow)
  }
  func webView(_ w: WKWebView, decidePolicyFor r: WKNavigationResponse, decisionHandler: @escaping @MainActor (WKNavigationResponsePolicy) -> Void) {
    let anexo = ((r.response as? HTTPURLResponse)?.value(forHTTPHeaderField: "Content-Disposition") ?? "").lowercased().hasPrefix("attachment")
    decisionHandler(r.canShowMIMEType && !anexo ? .allow : .download)
  }
  func webView(_ w: WKWebView, createWebViewWith c: WKWebViewConfiguration, for a: WKNavigationAction, windowFeatures f: WKWindowFeatures) -> WKWebView? {
    if let u = a.request.url { NSWorkspace.shared.open(u) }
    return nil
  }
  func webViewWebContentProcessDidTerminate(_ w: WKWebView) { w.reload() }

  // ---- descargas: vão para Transferências, como no navegador
  func webView(_ w: WKWebView, navigationAction a: WKNavigationAction, didBecome d: WKDownload) { d.delegate = self }
  func webView(_ w: WKWebView, navigationResponse r: WKNavigationResponse, didBecome d: WKDownload) { d.delegate = self }
  func download(_ d: WKDownload, decideDestinationUsing r: URLResponse, suggestedFilename nome: String, completionHandler: @escaping @MainActor (URL?) -> Void) {
    let pastaDestino = ambiente["PEKITY_DESCARGAS"].map { URL(fileURLWithPath: $0) } ?? FileManager.default.urls(for: .downloadsDirectory, in: .userDomainMask)[0]
    let base = (nome as NSString).deletingPathExtension; let ext = (nome as NSString).pathExtension
    var destino = pastaDestino.appendingPathComponent(nome); var k = 2
    while FileManager.default.fileExists(atPath: destino.path) { destino = pastaDestino.appendingPathComponent("\(base) \(k)" + (ext.isEmpty ? "" : ".\(ext)")); k += 1 }
    completionHandler(destino)
  }
  func downloadDidFinish(_ d: WKDownload) {
    // Faz saltar a pilha de Transferências na Dock.
    if let u = d.progress.fileURL { DistributedNotificationCenter.default().post(name: .init("com.apple.DownloadFileFinished"), object: u.path) }
    #if TESTE
    Teste.descarregou(d.progress.fileURL)
    #endif
  }
  func download(_ d: WKDownload, didFailWithError e: Error, resumeData: Data?) {
    let a = NSAlert(); a.messageText = "Não foi possível guardar o ficheiro."; a.informativeText = e.localizedDescription; a.runModal()
  }

  // ---- escolher ficheiros, avisos e confirmações
  func webView(_ w: WKWebView, runOpenPanelWith p: WKOpenPanelParameters, initiatedByFrame f: WKFrameInfo, completionHandler: @escaping @MainActor ([URL]?) -> Void) {
    let painel = NSOpenPanel(); painel.allowsMultipleSelection = p.allowsMultipleSelection; painel.canChooseDirectories = false
    painel.allowedContentTypes = [.png, .jpeg, .webP]
    painel.beginSheetModal(for: janela) { r in completionHandler(r == .OK ? painel.urls : nil) }
  }
  func webView(_ w: WKWebView, runJavaScriptAlertPanelWithMessage m: String, initiatedByFrame f: WKFrameInfo, completionHandler: @escaping @MainActor () -> Void) {
    let a = NSAlert(); a.messageText = m; a.beginSheetModal(for: janela) { _ in completionHandler() }
  }
  func webView(_ w: WKWebView, runJavaScriptConfirmPanelWithMessage m: String, initiatedByFrame f: WKFrameInfo, completionHandler: @escaping @MainActor (Bool) -> Void) {
    let a = NSAlert(); a.messageText = m; a.addButton(withTitle: "OK"); a.addButton(withTitle: "Cancelar")
    a.beginSheetModal(for: janela) { r in completionHandler(r == .alertFirstButtonReturn) }
  }

  // ---- menus
  @objc func recarregar() { web.reload() }
  @objc func tamanhoReal() { zoom(1) }
  @objc func aumentar() { zoom(min(web.pageZoom + 0.1, 2)) }
  @objc func diminuir() { zoom(max(web.pageZoom - 0.1, 0.6)) }
  private func zoom(_ z: Double) { web.pageZoom = z; UserDefaults.standard.set(z, forKey: "zoom") }
  @objc func verRegisto() { NSWorkspace.shared.open(registo) }
  @objc func abrirPasta() { NSWorkspace.shared.open(pasta) }

  private func menus() {
    let barra = NSMenu()
    func menu(_ titulo: String, _ itens: [NSMenuItem]) { let m = NSMenu(title: titulo); itens.forEach(m.addItem); let i = NSMenuItem(); i.submenu = m; barra.addItem(i) }
    func item(_ t: String, _ s: Selector?, _ k: String = "", _ mods: NSEvent.ModifierFlags = .command, alvo: AnyObject? = nil) -> NSMenuItem {
      let i = NSMenuItem(title: t, action: s, keyEquivalent: k); i.keyEquivalentModifierMask = mods; i.target = alvo; return i
    }
    let nome = "pekity"
    menu(nome, [item("Acerca de \(nome)", #selector(NSApplication.orderFrontStandardAboutPanel(_:))), .separator(),
                item("Ocultar \(nome)", #selector(NSApplication.hide(_:)), "h"), item("Ocultar outras", #selector(NSApplication.hideOtherApplications(_:)), "h", [.command, .option]),
                item("Mostrar todas", #selector(NSApplication.unhideAllApplications(_:))), .separator(), item("Sair de \(nome)", #selector(NSApplication.terminate(_:)), "q")])
    menu("Editar", [item("Desfazer", Selector(("undo:")), "z"), item("Refazer", Selector(("redo:")), "z", [.command, .shift]), .separator(),
                    item("Cortar", #selector(NSText.cut(_:)), "x"), item("Copiar", #selector(NSText.copy(_:)), "c"), item("Colar", #selector(NSText.paste(_:)), "v"),
                    item("Selecionar tudo", #selector(NSText.selectAll(_:)), "a")])
    menu("Visualização", [item("Recarregar", #selector(recarregar), "r", alvo: self), .separator(), item("Tamanho real", #selector(tamanhoReal), "0", alvo: self),
                          item("Aumentar", #selector(aumentar), "+", alvo: self), item("Diminuir", #selector(diminuir), "-", alvo: self), .separator(),
                          item("Ecrã completo", #selector(NSWindow.toggleFullScreen(_:)), "f", [.command, .control])])
    let janelas = NSMenu(title: "Janela")
    [item("Minimizar", #selector(NSWindow.performMiniaturize(_:)), "m"), item("Zoom", #selector(NSWindow.performZoom(_:))), .separator(), item("Fechar", #selector(NSWindow.performClose(_:)), "w")].forEach(janelas.addItem)
    let j = NSMenuItem(); j.submenu = janelas; barra.addItem(j); NSApp.windowsMenu = janelas
    menu("Ajuda", [item("Abrir a pasta da Pekity", #selector(abrirPasta), alvo: self), item("Ver o registo do servidor", #selector(verRegisto), alvo: self)])
    NSApp.mainMenu = barra
  }
}

let app = NSApplication.shared
let delegado = App()
app.delegate = delegado
app.setActivationPolicy(.regular)
app.run()
