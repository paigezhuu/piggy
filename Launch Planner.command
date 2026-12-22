#!/bin/bash
DIR="$(cd "$(dirname "$0")" && pwd)"
unset ELECTRON_RUN_AS_NODE
export PATH="/usr/local/bin:/opt/homebrew/bin:$PATH"

# Restart cleanly if an older instance is still running
pkill -f "Desktop/(planner|piggy)/node_modules/electron" 2>/dev/null || true
sleep 0.4

# Launch Electron directly via macOS LaunchServices (no npm/PATH dependency)
open -n "$DIR/node_modules/electron/dist/Electron.app" --args "$DIR"
exit 0
