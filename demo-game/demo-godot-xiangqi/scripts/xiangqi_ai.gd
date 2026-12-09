class_name XiangqiAI
extends RefCounted

const MAX_DEPTH := 2


func choose_move(board: XiangqiBoard) -> Dictionary:
	var moves: Array = board.get_all_legal_moves(board.side_to_move)
	if moves.is_empty():
		return {}

	moves.sort_custom(func(a: Dictionary, b: Dictionary) -> bool:
		return _capture_value(board, a) > _capture_value(board, b)
	)

	var best_move: Dictionary = moves[0]
	var maximizing: bool = board.side_to_move == XiangqiBoard.RED
	var best_score: int = -999999 if maximizing else 999999
	var alpha: int = -999999
	var beta: int = 999999

	for m in moves:
		board.make_move(m.fr, m.fc, m.tr, m.tc)
		var score: int = _minimax(board, MAX_DEPTH - 1, alpha, beta, not maximizing)
		board.undo_move()
		if maximizing:
			if score > best_score:
				best_score = score
				best_move = m
			alpha = maxi(alpha, score)
		else:
			if score < best_score:
				best_score = score
				best_move = m
			beta = mini(beta, score)
	return best_move


func _capture_value(board: XiangqiBoard, move: Dictionary) -> int:
	var captured: int = board.board[move.tr][move.tc]
	if captured == 0:
		return 0
	return int(XiangqiBoard.PIECE_VALUE[board.piece_type(captured)])


func _minimax(board: XiangqiBoard, depth: int, alpha: int, beta: int, maximizing: bool) -> int:
	var result: int = board.game_result()
	if result == XiangqiBoard.RED:
		return 50000 + depth
	if result == XiangqiBoard.BLACK:
		return -50000 - depth
	if depth <= 0:
		return board.evaluate()

	var moves: Array = board.get_all_legal_moves(board.side_to_move)
	if moves.is_empty():
		return -50000 - depth if maximizing else 50000 + depth

	moves.sort_custom(func(a: Dictionary, b: Dictionary) -> bool:
		return _capture_value(board, a) > _capture_value(board, b)
	)

	if maximizing:
		var value: int = -999999
		for m in moves:
			board.make_move(m.fr, m.fc, m.tr, m.tc)
			value = maxi(value, _minimax(board, depth - 1, alpha, beta, false))
			board.undo_move()
			alpha = maxi(alpha, value)
			if alpha >= beta:
				break
		return value

	var value2: int = 999999
	for m in moves:
		board.make_move(m.fr, m.fc, m.tr, m.tc)
		value2 = mini(value2, _minimax(board, depth - 1, alpha, beta, true))
		board.undo_move()
		beta = mini(beta, value2)
		if alpha >= beta:
			break
	return value2
