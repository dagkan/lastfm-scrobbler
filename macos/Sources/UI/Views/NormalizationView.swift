import SwiftUI
import AppKit
import UniformTypeIdentifiers

struct NormalizationView: View {
    @EnvironmentObject var appState: AppState
    @EnvironmentObject var engine: ScrobbleEngine
    @State private var rules: [NormalizationRule] = []
    @State private var editing: NormalizationRule?
    @State private var showEditor = false
    @State private var message: String?

    var body: some View {
        VStack(spacing: 0) {
            toolbar
            Divider()
            Table(rules) {
                TableColumn("") { rule in
                    Toggle("", isOn: Binding(
                        get: { rule.isEnabled },
                        set: { enabled in
                            appState.db.setRuleEnabled(id: rule.id, enabled: enabled)
                            engine.reloadRules()
                            load()
                        }
                    ))
                    .toggleStyle(.checkbox)
                    .labelsHidden()
                }
                .width(30)
                TableColumn(Loc.t("RuleField"), value: \.field.rawValue).width(70)
                TableColumn(Loc.t("RuleDescription"), value: \.description)
                TableColumn(Loc.t("RulePattern"), value: \.pattern)
                TableColumn(Loc.t("RuleReplacement"), value: \.replacement).width(100)
                TableColumn("") { rule in
                    if rule.isBuiltIn {
                        Image(systemName: "lock.fill").foregroundStyle(.secondary).font(.caption)
                    }
                }
                .width(30)
            }
            .contextMenu(forSelectionType: Int64.self) { ids in
                if let id = ids.first, ids.count == 1, let rule = rules.first(where: { $0.id == id }) {
                    Button(Loc.t("BtnEditRule")) { open(rule) }
                }
                Button(Loc.t("BtnDeleteSelected"), role: .destructive) {
                    for id in ids { appState.db.deleteRule(id: id) }
                    engine.reloadRules()
                    load()
                }
            } primaryAction: { ids in
                // Çift tıklama: düzenle
                if let id = ids.first, let rule = rules.first(where: { $0.id == id }) { open(rule) }
            }
            if let message {
                Divider()
                Text(message).font(.caption).foregroundStyle(.secondary)
                    .frame(maxWidth: .infinity, alignment: .leading).padding(8)
            }
        }
        .onAppear { load() }
        .sheet(isPresented: $showEditor) {
            RuleEditView(isPresented: $showEditor, rule: editing) { rule in
                appState.db.saveRule(rule)
                engine.reloadRules()
                load()
            }
        }
    }

    private var toolbar: some View {
        HStack(spacing: 8) {
            Text(Loc.t("NavNormalization")).font(.headline)
            Spacer()
            Button(Loc.t("BtnImport")) { importRules() }.buttonStyle(.bordered)
            Button(Loc.t("BtnExport")) { exportRules() }.buttonStyle(.bordered)
            Button(Loc.t("BtnAddRule")) { open(nil) }.buttonStyle(.bordered)
        }
        .padding(.horizontal, 16)
        .padding(.vertical, 10)
    }

    private func open(_ rule: NormalizationRule?) {
        editing = rule
        showEditor = true
    }

    private func load() { rules = appState.db.loadRules() }

    private func exportRules() {
        let panel = NSSavePanel()
        panel.allowedContentTypes = [.json]
        panel.nameFieldStringValue = "normalization-rules.json"
        guard panel.runModal() == .OK, let url = panel.url else { return }
        do {
            try RuleJSON.encode(rules.filter { !$0.isBuiltIn }).write(to: url)
            message = nil
        } catch {
            message = "\(Loc.t("RuleExportFailed")): \(error.localizedDescription)"
        }
    }

    private func importRules() {
        let panel = NSOpenPanel()
        panel.allowedContentTypes = [.json]
        guard panel.runModal() == .OK, let url = panel.url else { return }
        do {
            let imported = try RuleJSON.decode(Data(contentsOf: url))
            for r in imported { appState.db.saveRule(r) }
            engine.reloadRules()
            load()
            message = String(format: Loc.t("RuleImported"), imported.count)
        } catch {
            message = "\(Loc.t("RuleImportFailed")): \(error.localizedDescription)"
        }
    }
}

/// Ekle / düzenle penceresi: canlı regex doğrulaması ve "dene" satırı (Windows ile aynı).
struct RuleEditView: View {
    @Binding var isPresented: Bool
    let rule: NormalizationRule?
    let onSave: (NormalizationRule) -> Void
    @State private var field: NormalizationField = .title
    @State private var pattern = ""
    @State private var replacement = ""
    @State private var description = ""
    @State private var sample = ""

    private var regexError: String? {
        guard !pattern.isEmpty else { return nil }
        do { _ = try NSRegularExpression(pattern: pattern, options: .caseInsensitive); return nil }
        catch { return Loc.t("RuleInvalid") }
    }

    private var preview: String {
        guard !sample.isEmpty, regexError == nil, !pattern.isEmpty,
              let re = try? NSRegularExpression(pattern: pattern, options: .caseInsensitive) else { return "" }
        let out = re.stringByReplacingMatches(in: sample, range: NSRange(sample.startIndex..., in: sample),
                                              withTemplate: replacement)
        return out.trimmingCharacters(in: .whitespaces)
    }

    var body: some View {
        VStack(alignment: .leading, spacing: 14) {
            Text(Loc.t(rule == nil ? "BtnAddRule" : "BtnEditRule")).font(.title2.bold())

            VStack(alignment: .leading, spacing: 4) {
                Text(Loc.t("RuleField")).font(.caption).foregroundStyle(.secondary)
                Picker("", selection: $field) {
                    ForEach(NormalizationField.allCases, id: \.self) { Text($0.rawValue).tag($0) }
                }
                .labelsHidden().pickerStyle(.segmented)
            }

            inputField(Loc.t("RuleDescription"), text: $description)
            inputField(Loc.t("RulePattern"), text: $pattern)
            if let regexError {
                Text(regexError).font(.caption).foregroundStyle(.red)
            }
            inputField(Loc.t("RuleReplacement"), text: $replacement)

            Divider()
            Text(Loc.t("RuleTryIt")).font(.caption.bold()).foregroundStyle(.secondary)
            inputField(Loc.t("RuleSample"), text: $sample)
            HStack {
                Text(Loc.t("RuleResult") + ":").font(.caption).foregroundStyle(.secondary)
                Text(preview).font(.system(size: 12, design: .monospaced))
                Spacer()
            }

            HStack {
                Button(Loc.t("BtnCancel")) { isPresented = false }.buttonStyle(.bordered)
                Spacer()
                Button(Loc.t("BtnSave")) {
                    var r = rule ?? NormalizationRule(id: -1, field: field, pattern: pattern, replacement: replacement,
                                                      isEnabled: true, description: description, isBuiltIn: false)
                    r.field = field; r.pattern = pattern; r.replacement = replacement; r.description = description
                    onSave(r)
                    isPresented = false
                }
                .buttonStyle(.borderedProminent)
                .disabled(pattern.isEmpty || regexError != nil)
            }
        }
        .padding(24)
        .frame(width: 440)
        .onAppear {
            if let rule {
                field = rule.field; pattern = rule.pattern
                replacement = rule.replacement; description = rule.description
            }
        }
    }

    private func inputField(_ label: String, text: Binding<String>) -> some View {
        VStack(alignment: .leading, spacing: 4) {
            Text(label).font(.caption).foregroundStyle(.secondary)
            TextField(label, text: text).textFieldStyle(.roundedBorder)
        }
    }
}
