import Foundation

enum NormalizationField: String, CaseIterable, Sendable {
    case title = "Title"
    case artist = "Artist"
    case album = "Album"
}

struct NormalizationRule: Identifiable, Sendable {
    var id: Int64
    var field: NormalizationField
    var pattern: String
    var replacement: String
    var isEnabled: Bool
    var description: String
    var isBuiltIn: Bool

    static func getDefaults() -> [NormalizationRule] {
        var rules: [NormalizationRule] = []
        var id: Int64 = 1

        func rule(_ field: NormalizationField, _ desc: String, _ pattern: String, _ replacement: String) -> NormalizationRule {
            let r = NormalizationRule(id: id, field: field, pattern: pattern, replacement: replacement,
                                     isEnabled: true, description: desc, isBuiltIn: true)
            id += 1
            return r
        }

        // Album cleanup
        rules.append(rule(.album, "Deluxe Edition", #"\s*[\(\[](Deluxe Edition|Deluxe Version|Super Deluxe|Super Deluxe Edition|Super Deluxe Version)[\)\]]"#, ""))
        rules.append(rule(.album, "Expanded Edition", #"\s*[\(\[](Expanded Edition|Expanded Version)[\)\]]"#, ""))
        rules.append(rule(.album, "Anniversary Edition", #"\s*[\(\[](Anniversary Edition|[0-9]+th Anniversary Edition)[\)\]]"#, ""))
        rules.append(rule(.album, "Remastered (album)", #"\s*[\(\[](Remastered [0-9]{4}|[0-9]{4} Remaster|Remaster)[\)\]]"#, ""))
        rules.append(rule(.album, "Bonus Track/Standard", #"\s*[\(\[](Bonus Track Version|Standard Edition|Original Recording Remastered)[\)\]]"#, ""))
        rules.append(rule(.album, "Collector editions", #"\s*[\(\[](Complete Edition|Collector's Edition|Platinum Edition)[\)\]]"#, ""))
        // Title cleanup
        rules.append(rule(.title, "Remastered (track)", #"\s*-\s*Remastered\s*[0-9]*"#, ""))
        rules.append(rule(.title, "Remastered brackets (track)", #"\s*[\(\[](Remastered [0-9]{4}|[0-9]{4} Remaster|Remaster|Remastered)[\)\]]"#, ""))
        rules.append(rule(.title, "Explicit/Radio/Single", #"\s*[\(\[](Explicit|Clean Version|Radio Edit|Radio Version|Single Version)[\)\]]"#, ""))
        // Artist cleanup
        rules.append(rule(.artist, "Normalize feat. format", #"\s+(feat\.|ft\.|Feat\.|Ft\.|featuring|Featuring)\s+"#, " feat. "))

        return rules
    }
}

/// Dışa/İçe aktarım biçimi (Windows ile uyumlu): alan adı ("Title"/"Artist"/"Album") ya da 0/1/2.
enum RuleJSON {
    static func encode(_ rules: [NormalizationRule]) throws -> Data {
        let arr: [[String: Any]] = rules.map {
            ["Field": $0.field.rawValue, "Pattern": $0.pattern, "Replacement": $0.replacement,
             "IsEnabled": $0.isEnabled, "Description": $0.description, "IsBuiltIn": $0.isBuiltIn, "AppFilter": ""]
        }
        return try JSONSerialization.data(withJSONObject: arr, options: [.prettyPrinted, .sortedKeys])
    }

    static func decode(_ data: Data) throws -> [NormalizationRule] {
        guard let arr = try JSONSerialization.jsonObject(with: data) as? [[String: Any]] else {
            throw NSError(domain: "RuleJSON", code: 1, userInfo: [NSLocalizedDescriptionKey: "Not a list of rules"])
        }
        func key(_ d: [String: Any], _ k: String) -> Any? {
            d.first { $0.key.lowercased() == k.lowercased() }?.value
        }
        return arr.compactMap { d in
            let field: NormalizationField
            switch key(d, "Field") {
            case let n as Int: field = [NormalizationField.title, .artist, .album][max(0, min(n, 2))]
            case let t as String: field = NormalizationField.allCases.first { $0.rawValue.lowercased() == t.lowercased() } ?? .title
            default: field = .title
            }
            guard let pattern = key(d, "Pattern") as? String, !pattern.isEmpty else { return nil }
            return NormalizationRule(id: -1, field: field, pattern: pattern,
                                     replacement: key(d, "Replacement") as? String ?? "",
                                     isEnabled: key(d, "IsEnabled") as? Bool ?? true,
                                     description: key(d, "Description") as? String ?? "",
                                     isBuiltIn: false)
        }
    }
}
