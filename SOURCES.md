# SOURCES v1
rule=append 1 line per design; fmt `subsys|design|source|url/section`; src=public standards or user-supplied specs only
root|license text|GPL-3.0-or-later|/usr/share/common-licenses/GPL-3 (Debian), sha256 3972dc9744f6499f0f9b2dbf76696f2ae7ad8af9b23dde66d6af86c9dfb36986
build|foreign link steps imports->cc image->link|rattle 3237c1496|rattle/compiler/backend/abi/ffi/README.md "Building"
build|unproved build, std crate order|rattle 3237c1496|rattle/README.md "Building without proofs"
build|compiler bootstrap stages|rattle 3237c1496|rattle/bootstrap/README.md
audio|PCM open/set_params/get_params/writei/readi/recover/start/close|ALSA library API reference|https://www.alsa-project.org/alsa-doc/alsa-lib/group___p_c_m.html
audio|device-name filter (file/tee plugins write files or run commands)|ALSA PCM plugins reference; own probes on libasound 1.2.11|https://www.alsa-project.org/alsa-doc/alsa-lib/pcm_plugins.html
audio|foreign contracts as axioms, handle as &'static mut of a zero-size struct|rattle 3237c1496|rattle/compiler/backend/abi/ffi/README.md "Writing an axiom"
audio|WAVE chunks, pad byte, fmt/fact/data|IBM+Microsoft Multimedia Programming Interface and Data Specifications 1.0, 1991|RIFF; WAVE
audio|WAVE_FORMAT_EXTENSIBLE|Microsoft WAVEFORMATEXTENSIBLE|https://learn.microsoft.com/windows/win32/api/mmreg/ns-mmreg-waveformatextensible
audio|radix-2 decimation-in-time FFT|DFT definition; Cooley+Tukey 1965, Math. Comp. 19(90):297-301|whole paper
audio|spectrum: periodic Hann, unscaled magnitudes|Hann window definition|0.5-0.5cos(2*pi*i/N)
build|proving steps, std options|rattle 3237c1496|rattle/bazel/{rules,proofs,logic}.bzl, library/*/BUILD.bazel
build|call table, logic hashes|rattle 3237c1496|rattle/bootstrap/steps.sh, bazel/hash_library.sh
build|cache deletion|rattle 3237c1496|rattle/docs/THREAT_MODEL.md "Stale AnTT caches"
