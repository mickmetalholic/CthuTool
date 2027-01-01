# Media health checks

~~~sh
node scripts/audit-nas.mjs --root "//KAELTHAS/<share>/Film (2020)" --movie --checks health --level probe
~~~

- probe (default for health) uses ffprobe on each included video for container duration, dimensions, streams, language tags, audio/video start and duration differences.
- deep additionally reads packet timestamps for the first video and first audio stream, sorts to account for frame reordering and reports intervals of at least two seconds. Review edits, sparse streams and time-base discontinuities before deciding that footage is missing.
- decode adds ffmpeg decoding of all audio and video tracks to a null sink, stopping on the first fatal error. This may read an entire work several times. Use on a small isolated work and only when requested. No output media is created.

Use trusted current FFmpeg tools on PATH. A failed tool, unsupported container, 32 MiB output bound or timeout means the check is incomplete. Timeouts are 45 seconds for probing, ten minutes per packet stream and one hour per decode. Review Issues even with Complete true. No test certifies an entire release or checks all dialogue. For suspected truncation compare previous and next episodes, credits, title cards and a verified reference. Preserve an alternate playable cut while investigating.
