# Steps To Swap Project / (A2 root) with /a3

This will keep A2 which is the root project as /a2/a2-snapshot.zip and move the contents of /a3 to /

This allows all of the value of architecture version 2 to be preserved as a reference point

1. Create a folder copy of the current project to somewhere on my filesystem outside the repo parent folder as a3-snapshot.
2. Copy a3-snapshot to a3-snapshot-backup
3. Copy a3-snapshot to a2-snapshot.
4. Remove ./a3 from a2-snapshot.
5. remove /.git from a2-snapshot.
6. remove all but .git and .gitignore from a3-snapshot
7. copy a3-snapshot-backup/a3 into a3-snapshot/
8. zip a2-snapshot into a2-snapshot.zip
9. copy a2-snapshot.zip into a3-snapshot/a2
10. merge a3-snapshot into project / - remove files if necessary