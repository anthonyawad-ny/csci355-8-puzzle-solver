"""Validate Electron input, call the solver, and return JSON."""
import json
import sys


def main():
    try:
        if len(sys.argv) != 2:
            raise ValueError('Expected one board.')
        board = json.loads(sys.argv[1])
        if (not isinstance(board, list) or len(board) != 9
                or any(type(tile) is not int for tile in board)
                or sorted(board) != list(range(9))):
            raise ValueError('Use each integer from 0 to 8 exactly once.')
    except (ValueError, TypeError) as error:
        print(json.dumps({'ok': False, 'error': str(error)}))
        return

    try:
        from solver import solve
        print(json.dumps({'ok': True, 'path': solve(board)}))
    except Exception:
        print(json.dumps({'ok': False, 'error': 'The solver could not finish.'}))


if __name__ == '__main__':
    main()
