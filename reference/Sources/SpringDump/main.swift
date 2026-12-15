// Dumps SwiftUI's own Spring: its physical parameters and its position and
// velocity over time, for the named presets and a grid of duration × bounce.
// swift run -c release SpringDump > ../test/fixtures/apple-springs.json
import Foundation
import SwiftUI

struct Sample: Encodable { let t: Double; let v: Double; let dv: Double }
struct Case: Encodable {
    let name: String
    let duration: Double, bounce: Double
    let response: Double, dampingRatio: Double
    let stiffness: Double, damping: Double, mass: Double
    let settlingDuration: Double
    let samples: [Sample]
}

func dump(_ name: String, _ s: Spring) -> Case {
    var samples: [Sample] = []
    var t = 0.0
    while t <= 2.0 + 1e-9 {
        samples.append(Sample(t: t, v: s.value(target: 1.0, initialVelocity: 0, time: t),
                              dv: s.velocity(target: 1.0, initialVelocity: 0, time: t)))
        t += 0.005
    }
    return Case(name: name, duration: s.duration, bounce: s.bounce, response: s.response, dampingRatio: s.dampingRatio,
                stiffness: s.stiffness, damping: s.damping, mass: s.mass, settlingDuration: s.settlingDuration, samples: samples)
}

var cases: [Case] = [
    dump("smooth", .smooth), dump("snappy", .snappy), dump("bouncy", .bouncy),
    dump("smooth(0.3,0.1)", .smooth(duration: 0.3, extraBounce: 0.1)),
    dump("snappy(0.3,0.1)", .snappy(duration: 0.3, extraBounce: 0.1)),
    dump("bouncy(0.3,0.1)", .bouncy(duration: 0.3, extraBounce: 0.1)),
    dump("response(0.55,0.825)", Spring(response: 0.55, dampingRatio: 0.825)),
    dump("mass(2,300,20)", Spring(mass: 2, stiffness: 300, damping: 20)),
]
for d in [0.2, 0.35, 0.5, 0.8, 1.2] {
    for b in [-0.8, -0.5, -0.2, 0.0, 0.15, 0.3, 0.5, 0.8] {
        cases.append(dump("spring(\(d),\(b))", Spring(duration: d, bounce: b)))
    }
}
// Also velocity carry-over: a spring retargeted with initial velocity.
let s = Spring(duration: 0.5, bounce: 0.2)
var withV: [Sample] = []
var t = 0.0
while t <= 1.5 + 1e-9 { withV.append(Sample(t: t, v: s.value(target: 1.0, initialVelocity: 3.0, time: t), dv: s.velocity(target: 1.0, initialVelocity: 3.0, time: t))); t += 0.005 }

struct Out: Encodable { let cases: [Case]; let initialVelocity: [Sample]; let animationDefault: String; let animationSpring: String }
let out = Out(cases: cases, initialVelocity: withV,
              animationDefault: String(describing: Animation.default),
              animationSpring: String(describing: Animation.spring))
let enc = JSONEncoder(); enc.outputFormatting = [.sortedKeys]
FileHandle.standardOutput.write(try! enc.encode(out))
