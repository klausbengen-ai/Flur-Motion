"""Check Shelly's documented restriction on Unicode escapes in JS string literals.

This is a targeted compatibility guard, not a complete Shelly interpreter.
JSON containers may use Unicode escapes; this check runs on the decoded JS source.
"""

def unicode_escape_positions(source):
    found = []
    i = 0
    quote = None
    while i < len(source):
        c = source[i]
        if quote is not None:
            if c == '\\':
                if i + 1 < len(source) and source[i + 1] == 'u':
                    found.append(i)
                i += 2
                continue
            if c == quote:
                quote = None
            i += 1
            continue
        if source.startswith('//', i):
            end = source.find('\n', i + 2)
            i = len(source) if end < 0 else end + 1
        elif source.startswith('/*', i):
            end = source.find('*/', i + 2)
            i = len(source) if end < 0 else end + 2
        else:
            if c in ['"', "'"]:
                quote = c
            i += 1
    return found


def assert_supported_strings(source):
    positions = unicode_escape_positions(source)
    if positions:
        line = source.count('\n', 0, positions[0]) + 1
        raise ValueError(f'Shelly does not support Unicode escapes in JS strings (line {line}); use literal UTF-8.')
