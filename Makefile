# .dist/webapp-<os>-<arch>
# A dot directory, because webjs check reads every other directory and a stale copy fails it.
# A directory. Infra copies it to /opt/zapstore/releases and links <id>-current.
# CSS is already built. The bun binary is in the directory. The server does not
# install packages.

NAME := webapp

uname_s := $(shell uname -s)
uname_m := $(shell uname -m)
ifeq ($(uname_s),Darwin)
HOST_OS := darwin
else
HOST_OS := linux
endif
ifeq ($(uname_m),x86_64)
HOST_ARCH := amd64
else
HOST_ARCH := arm64
endif

GOOS ?= $(HOST_OS)
GOARCH ?= $(HOST_ARCH)

BUN_VERSION := $(shell bun --version)
ifeq ($(GOOS)-$(GOARCH),linux-amd64)
BUN_TARGET := bun-linux-x64
NODE_ARCH := x64
else ifeq ($(GOOS)-$(GOARCH),linux-arm64)
BUN_TARGET := bun-linux-aarch64
NODE_ARCH := arm64
else ifeq ($(GOOS)-$(GOARCH),darwin-arm64)
BUN_TARGET := bun-darwin-aarch64
NODE_ARCH := arm64
else ifeq ($(GOOS)-$(GOARCH),darwin-amd64)
BUN_TARGET := bun-darwin-x64
NODE_ARCH := x64
endif

BIN := .dist/$(NAME)-$(GOOS)-$(GOARCH)
LOCALBIN := $(HOME)/.local/bin
BUN_CACHE := $(HOME)/.cache/zapstore
BUN_ZIP := $(BUN_CACHE)/$(BUN_TARGET)-$(BUN_VERSION).zip
BUN_URL := https://github.com/oven-sh/bun/releases/download/bun-v$(BUN_VERSION)/$(BUN_TARGET).zip

.DEFAULT_GOAL := help
.PHONY: help build darwin-arm64 linux-arm64 linux-amd64 clean

help: ## List targets
	@awk 'BEGIN { FS = ":.*## " } /^[a-zA-Z0-9_.-]+:.*## / { printf "  %-20s %s\n", $$1, $$2 }' $(MAKEFILE_LIST)

build: ## Build .dist/<name>-<os>-<arch>; link it when built for this machine
	@test -n "$(BUN_TARGET)" || { echo "unsupported target $(GOOS)-$(GOARCH)" >&2; exit 1; }
	@command -v bun >/dev/null || { echo "bun is not installed" >&2; exit 1; }
	@test -f node_modules/.bin/tailwindcss || { echo "run bun install first" >&2; exit 1; }
	set -eu; \
	mkdir -p .dist "$(BUN_CACHE)"; \
	rm -rf "$(BIN)"; \
	mkdir -p "$(BIN)/public"; \
	bun build lib/vendor/noble-entry.ts --outfile=lib/vendor/noble.browser.js --format=esm --packages=bundle; \
	bun build lib/vendor/applesauce-entry.ts --outfile=lib/vendor/applesauce.browser.js --format=esm --packages=bundle; \
	cp -R app components modules lib db "$(BIN)/"; \
	cp -R public/. "$(BIN)/public/"; \
	cp package.json bun.lock env.ts loopback.ts middleware.ts tsconfig.json "$(BIN)/"; \
	find "$(BIN)" -name .DS_Store -delete; \
	bun --bun tailwindcss -i ./public/input.css -o "$(BIN)/public/tailwind.css"; \
	(cd "$(BIN)" && bun install --production --frozen-lockfile --ignore-scripts); \
	if [ ! -f "$(BUN_ZIP)" ]; then \
		BUN_URL="$(BUN_URL)" BUN_ZIP="$(BUN_ZIP)" bun -e 'const r = await fetch(process.env.BUN_URL); if (!r.ok) throw new Error("bun download failed: " + r.status); await Bun.write(process.env.BUN_ZIP + ".partial", r);'; \
		mv "$(BUN_ZIP).partial" "$(BUN_ZIP)"; \
	fi; \
	rm -rf "$(BUN_CACHE)/unpack-$(BUN_TARGET)"; \
	mkdir -p "$(BUN_CACHE)/unpack-$(BUN_TARGET)"; \
	unzip -q -o "$(BUN_ZIP)" -d "$(BUN_CACHE)/unpack-$(BUN_TARGET)"; \
	install -m 0755 "$(BUN_CACHE)/unpack-$(BUN_TARGET)/$(BUN_TARGET)/bun" "$(BIN)/bun"; \
	PKG="$(BIN)/package.json" bun -e 'const fs=require("node:fs"); const p=process.env.PKG; const j=JSON.parse(fs.readFileSync(p,"utf8")); if (j.webjs && j.webjs.start) delete j.webjs.start.before; if (j.webjs && j.webjs.start && Object.keys(j.webjs.start).length===0) delete j.webjs.start; fs.writeFileSync(p, JSON.stringify(j, null, 2)+"\n");'; \
	printf '%s\n' '#!/bin/sh' 'set -eu' 'cd "$$(dirname "$$0")"' 'exec ./bun --preload ./loopback.ts --bun ./node_modules/.bin/webjs start' > "$(BIN)/webapp"; \
	chmod 0755 "$(BIN)/webapp"
ifeq ($(GOOS)-$(GOARCH),$(HOST_OS)-$(HOST_ARCH))
	ln -sfn $(BIN)/webapp $(NAME)
	@if [ -d "$(LOCALBIN)" ]; then \
		ln -sfn "$(CURDIR)/$(BIN)/webapp" "$(LOCALBIN)/$(NAME)" || exit 1; \
		echo "linked $(LOCALBIN)/$(NAME)"; \
	fi
endif

darwin-arm64: ## macOS arm64 → .dist/ only
	$(MAKE) build GOOS=darwin GOARCH=arm64

linux-arm64: ## Linux arm64 → .dist/ only
	$(MAKE) build GOOS=linux GOARCH=arm64

linux-amd64: ## Linux amd64 → .dist/ only
	$(MAKE) build GOOS=linux GOARCH=amd64

clean: ## Remove .dist/ and symlinks
	rm -rf .dist
	rm -f $(NAME)
	@l="$(LOCALBIN)/$(NAME)"; \
	if [ -L "$$l" ]; then \
		case "$$(readlink "$$l")" in "$(CURDIR)/.dist/"*) rm -f "$$l";; esac; \
	fi
