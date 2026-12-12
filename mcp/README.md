# morocco-crs MCP server

Local stdio server for `@akal-labs/morocco-crs`. Install it from a checkout. The package is private and is not published on npm.

## Installation

Use Node.js 22 or 24. From the checkout root:

```sh
cd mcp
npm ci --no-audit --no-fund
npm test
```

Installation needs npm registry access unless the dependencies are cached. The running server makes no network connections and sends no telemetry. It reads stdin and writes only MCP messages to stdout. The client starts it with `node /absolute/path/to/morocco-crs/mcp/server.js`.

## Client configuration

Replace `/absolute/path/to/morocco-crs` with the checkout path. If the client cannot find `node`, set `command` to its absolute path. Preserve existing entries when editing a configuration file.

### Claude Code

Add to `.mcp.json` at the root of the project where you use Claude Code. Approve the server when prompted. Run `/mcp` to check its status.

```json
{
  "mcpServers": {
    "morocco-crs": {
      "type": "stdio",
      "command": "node",
      "args": ["/absolute/path/to/morocco-crs/mcp/server.js"]
    }
  }
}
```

### Claude Desktop

Open **Settings → Developer → Edit Config**. Add to `claude_desktop_config.json` and restart Claude Desktop.

```json
{
  "mcpServers": {
    "morocco-crs": {
      "command": "node",
      "args": ["/absolute/path/to/morocco-crs/mcp/server.js"]
    }
  }
}
```

### Cursor

Add to `.cursor/mcp.json` at the project root or `~/.cursor/mcp.json` for all projects.

```json
{
  "mcpServers": {
    "morocco-crs": {
      "command": "node",
      "args": ["/absolute/path/to/morocco-crs/mcp/server.js"]
    }
  }
}
```

### VS Code

Add to `.vscode/mcp.json` at the workspace root. Run **MCP: List Servers** to start or inspect the server.

```json
{
  "servers": {
    "morocco-crs": {
      "type": "stdio",
      "command": "node",
      "args": ["/absolute/path/to/morocco-crs/mcp/server.js"]
    }
  }
}
```

## Tools

Use named arguments. Geographic coordinates are longitude (`lon`) then latitude (`lat`) in signed decimal degrees. Projected coordinates are easting then northing in metres (`x`, `y` for Lambert).

| Tool | Arguments | Result |
| --- | --- | --- |
| `to_wgs84` | `x`, `y`, `zone` | WGS 84 `lon`, `lat` with source Lambert zone and transformation metadata. |
| `from_wgs84` | `lon`, `lat`, optional `zone` | Lambert `x`, `y` with target zone and transformation metadata. Omit `zone` to choose by latitude. |
| `find_zone` | `zone` | Lambert definition. `latOrigin` is in decimal degrees, `x0` and `y0` in metres, and `k0` is unitless. |
| `to_utm` | `lon`, `lat`, optional `zone` | WGS 84 UTM `easting`, `northing`, `zone`, `hemisphere` and EPSG `code`. Omit `zone` to choose by longitude. |
| `from_utm` | `easting`, `northing`, `zone` | WGS 84 `lon`, `lat` with source UTM zone, hemisphere and EPSG code. |
| `format_dms` | `value` in signed decimal degrees, `axis` (`lon` or `lat`), optional `options` | DMS `text` for one angle. `options.decimals`: 0–6 decimal places for seconds (default 2). `options.hemisphere`: use letters rather than a sign (default `true`). |
| `parse_dms` | `text`, optional `axis` (`lon` or `lat`) | One angle as `value` in signed decimal degrees. Supply `axis` to check its range and hemisphere. |

Lambert zones are `1`–`4`, `I`–`IV`, or EPSG `26191`, `26192`, `26194`, `26195` (number or code such as `EPSG:26191`). EPSG:26193 is unsupported. UTM zones are numeric `28`, `29` or `30`, all northern. For inverse conversions, use the source zone. Do not infer it from the coordinates.

Successful calls include `warnings` in the structured result and its JSON text copy. The array is empty when there are no warnings. Lambert transformations retain the core warnings and accuracy metadata. The [core limits](../README.md#limits) still apply.

Invalid tool arguments return `isError: true`. The error text includes `INVALID_INPUT`, `OUTSIDE_MOROCCO`, `UNKNOWN_ZONE` or `INVALID_DMS`. Unknown fields and wrong argument types are rejected.
