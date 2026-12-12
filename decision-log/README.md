# Decision log

This folder records how the program was built: what was decided, why, and the evidence for each call. It is a working record, not game content.

`program.tsv` is the root coordinator's log. `atf-<n>.tsv` is one PR owner's log. Columns: `ts`, `phase`, `decision`, `why`, `evidence`, `result`. GitHub renders a committed TSV as a table. To read one in a terminal:

```bash
column -s$'\t' -t decision-log/program.tsv
```

`media/` holds the screenshots and review videos for each PR. They are large and are not committed. Re-run a check lane to regenerate them. See `../tools/` for the scripts that prove the numbers.
