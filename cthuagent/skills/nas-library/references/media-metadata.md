# NFO, images and exclusions

Run from the installed skill directory against one work. The default filename audit needs only Node. Add --movie for films. Combine checks by comma without spaces.

~~~sh
node scripts/audit-nas.mjs --root "//KAELTHAS/<share>/Show (2020)" --checks metadata,ignore
~~~

The metadata check uses Python 3 (python on Windows, python3 on macOS) in isolated mode. It reads up to 4 MiB per NFO, accepts UTF-8 or BOM-marked UTF-16 and handles multiple episode XML records. It rejects DTDs and reports malformed or unreadable data. Review record type, nonempty title and plot, date, year, season and episode, IDs and lockdata. Compare shared IDs across episodes against actual multi-episode coverage. Preserve all NFO variants when identifiers or plots disagree. An unavailable reader means incomplete evidence.

Check tvshow.nfo, season.nfo, film and episode NFOs, poster, background, season posters and thumbnails. A missing named file is a review candidate. Nonempty image bytes alone do not establish usable artwork. Verify aspect ratio, decoded content and server image hashes separately. Preserve originals and document any service-generated image.

The ignore check lists .ignore, .nomedia and .plexignore, including exact ancestor marker paths in 03.* shares. It does not traverse share roots, evaluate every glob or infer effective behavior. Verify the share's recycle rule and test expected exclusions against each server. Never descend into a recycle bin for a media audit. Inspect skipped directories separately as appropriate. Preserve Inbox, 资料, 待核实 and intentional exclusions. A missing server entry alone is not authority to remove a marker.
