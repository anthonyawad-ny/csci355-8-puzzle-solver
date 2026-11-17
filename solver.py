from heapq import heappop, heappush

GOAL = (1, 2, 3, 4, 5, 6, 7, 8, 0)
def get_neighbors(board):
    blank = board.index(0)
    row, col = divmod(blank, 3)
    neighbors = []

    for row_change, col_change in [(-1, 0), (1, 0), (0, -1), (0, 1)]:
        new_row = row + row_change
        new_col = col + col_change

        if 0 <= new_row < 3 and 0 <= new_col < 3:
            tile = new_row * 3 + new_col
            next_board = list(board)
            next_board[blank], next_board[tile] = next_board[tile], next_board[blank]
            neighbors.append(tuple(next_board))

    return neighbors

def manhattan_distance(board):
    distance = 0

    for index, tile in enumerate(board):
        if tile == 0:
            continue

        row, col = divmod(index, 3)
        goal_row, goal_col = divmod(tile - 1, 3)
        distance += abs(row - goal_row) + abs(col - goal_col)

    return distance


def solve(start):
    start = tuple(start)
    frontier = [(manhattan_distance(start), 0, start)]
    best_cost = {start: 0}
    parent = {start: None}

    while frontier:
        _, moves, board = heappop(frontier)

        if moves != best_cost[board]:
            continue

        if board == GOAL:
            path = []
            while board is not None:
                path.append(board)
                board = parent[board]
            path.reverse()
            return path

        for neighbor in get_neighbors(board):
            next_moves = moves + 1

            if neighbor in best_cost and next_moves >= best_cost[neighbor]:
                continue

            best_cost[neighbor] = next_moves
            parent[neighbor] = board
            priority = next_moves + manhattan_distance(neighbor)
            heappush(frontier, (priority, next_moves, neighbor))

    return None