import SwiftUI
import WebKit

@main
struct NgocRongOnlineApp: App {
    var body: some Scene {
        WindowGroup { GameView() }
    }
}

struct GameView: View {
    var body: some View {
        GameWebView()
            .ignoresSafeArea()
            .statusBarHidden(true)
    }
}

struct GameWebView: UIViewRepresentable {
    func makeUIView(context: Context) -> WKWebView {
        let config = WKWebViewConfiguration()
        config.allowsInlineMediaPlayback = true
        let web = WKWebView(frame: .zero, configuration: config)
        web.scrollView.isScrollEnabled = false
        web.scrollView.bounces = false
        web.backgroundColor = UIColor(red: 8/255, green: 19/255, blue: 38/255, alpha: 1)
        web.isOpaque = false
        web.load(URLRequest(url: URL(string: "https://ngominhtiendev1-art.github.io/EXIT-PRO-GAMING1/dragon-world.html")!))
        return web
    }
    func updateUIView(_ uiView: WKWebView, context: Context) {}
}
