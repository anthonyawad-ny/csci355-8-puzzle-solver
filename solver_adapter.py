"""Pass a board from Electron to the solver and return its path as JSON."""
import json
import sys

from solver import solve


if __name__ == '__main__':
    board = json.loads(sys.argv[1])
    print(json.dumps(solve(board)))
