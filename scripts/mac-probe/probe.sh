sw_vers; S="$GITHUB_WORKSPACE/scripts/mac-probe"; clang -fobjc-arc -w -framework AppKit -o m "$S/methods.m" && ./m
