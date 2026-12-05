import SwiftUI
import AppKit

@main
struct LastFmScrobblerApp: App {
    @NSApplicationDelegateAdaptor(AppDelegate.self) var appDelegate

    var body: some Scene {
        Settings { EmptyView() }
    }
}

final class AppDelegate: NSObject, NSApplicationDelegate, @unchecked Sendable {
    private var statusBarController: StatusBarController?
    private var appState: AppState?

    func applicationDidFinishLaunching(_ notification: Notification) {
        NSApp.setActivationPolicy(.regular)   // Dock icon + menu-bar item
        NSApp.appearance = NSAppearance(named: .darkAqua)
        guard !isAnotherInstanceRunning() else { NSApp.terminate(nil); return }

        Telemetry.installCrashHandlers()

        let state = AppState()
        self.appState = state

        let controller = StatusBarController(appState: state)
        self.statusBarController = controller

        Task { @MainActor in
            await state.start()
            Telemetry.ping()
        }
    }

    // Keep scrobbling when the window is closed; it lives on in the menu bar and Dock.
    func applicationShouldTerminateAfterLastWindowClosed(_ sender: NSApplication) -> Bool { false }

    // Clicking the Dock icon brings the window back.
    func applicationShouldHandleReopen(_ sender: NSApplication, hasVisibleWindows flag: Bool) -> Bool {
        if !flag { statusBarController?.showMainWindow() }
        return true
    }

    private func isAnotherInstanceRunning() -> Bool {
        guard let bundleId = Bundle.main.bundleIdentifier else { return false }
        let apps = NSRunningApplication.runningApplications(withBundleIdentifier: bundleId)
        return apps.contains { $0 != NSRunningApplication.current }
    }
}
