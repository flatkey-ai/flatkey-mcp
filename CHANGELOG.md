# Changelog

## Unreleased

- The server no longer says that the address of a finished video only opens with your API key. Anyone who has the address can open it until it expires.
- New files for the hosted server: `gemini-extension.json` for Gemini CLI, `mcp.json` and `.cursor-plugin/plugin.json` for Grok Build, and a workflow that sends `server.json` to the MCP Registry.

## 0.2.0 (December 25, 2026)

- A call without a model runs on a current model that your key can use and that takes the other options. Before, it always used one fixed model, and failed once that model was gone.
- Every video model has its own resolutions, lengths and number of references. An option it does not take is refused before anything is spent.
- A video without a length is 5 seconds long, and a video without a resolution is 720p or the nearest one.
- Kling, Seedream and Grok Imagine requests are sent in the form these models read.

## 0.1.0

- First version: `generate_image`, `generate_video`, `get_video`, `list_models` and `get_credits`, on your computer or as an HTTP server.
