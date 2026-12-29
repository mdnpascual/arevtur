# Copied from PoB src

- src/HeadlessWrapper.lua (https://github.com/PathOfBuildingCommunity/PathOfBuilding)
- sha1.lua - it's not in the github repo, but it's created in the root dir after installing PoB.

# luajit

Must be able to parse PoB's lua; PoB 0.28+ uses compound assignment (`+=`). Build the commit pinned in PoB's
`Dockerfile`. Currently `2460b3ff93a1c955de3d62cfc825de7d68dc272e` (2.1.1784580905) for windows; the linux binary is
still 2.1.1737090214 and needs rebuilding.

1. `git clone https://github.com/LuaJIT/LuaJIT`
1. `cd LuaJIT`
1. `git checkout <commit>`
1. Obtaining `luajit.exe` and `lua51.dll` for windows
   1. Open the Visual Studio `x64 Native Tools Command Prompt`
   1. `cd src`
   1. `msvcbuild`
   1. Copy both `luajit.exe` and `lua51.dll` to `<arevtur-path>/src/services/pobApi/`. They must come from the same build.
1. Obtaining `luajit` for linux
   1. `make BUILDMODE=static`
   1. `cp src/luajit <arevtur-path>/src/services/pobApi/`

More documentation: https://github.com/LuaJIT/LuaJIT

# Integration

- pobApi.lua
- pobApi.js 
