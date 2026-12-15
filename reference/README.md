# SpringDump

Samples SwiftUI's own `Spring` (parameters, position and velocity every 5 ms) into `../test/fixtures/apple-springs.json`, which the tests compare against. Needs macOS 14+ and Swift 5.9+.

```sh
swift run -c release SpringDump > ../test/fixtures/apple-springs.json
```
