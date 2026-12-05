import CoreGraphics
let l = CGWindowListCopyWindowInfo([.optionOnScreenOnly], kCGNullWindowID) as! [[String: Any]]
for w in l where (w["kCGWindowOwnerName"] as? String ?? "").contains("Scrobbler") && (w["kCGWindowBounds"] as! [String: Any])["Width"] as! Int > 600 { print(w["kCGWindowNumber"]!, w["kCGWindowBounds"]!) }
