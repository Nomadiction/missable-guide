"""Process exit codes of the project scripts."""

# The check or the build finished without problems.
EXIT_OK = 0
# data/ breaks a project rule, so nothing may be built from it.
EXIT_INVALID_DATA = 1
# A text breaks a hard rule of WRITING-STYLE when the linter runs by hand.
EXIT_STYLE_PROBLEMS = 1
# The code Claude Code reads as "show stderr to the agent" in a PostToolUse hook.
EXIT_HOOK_FEEDBACK = 2
