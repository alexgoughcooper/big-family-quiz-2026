#!/bin/zsh -l
cd "$(dirname "$0")"
(sleep 1.5; open "http://localhost:2026/tv") &
exec caffeinate -dis node server.js
