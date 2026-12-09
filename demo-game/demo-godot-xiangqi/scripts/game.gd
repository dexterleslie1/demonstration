extends Control

const CELL := 64.0
const MARGIN_X := 56.0
const MARGIN_Y := 72.0
const PIECE_R := 26.0

var board: XiangqiBoard
var ai: XiangqiAI
var selected: Vector2i = Vector2i(-1, -1)
var legal_targets: Array[Vector2i] = []
var last_move: Dictionary = {}
var status_text := "红方行棋"
var game_over := false
var ai_thinking := false
var captured_red: Array[int] = []
var captured_black: Array[int] = []
var cjk_font: Font

@onready var status_label: Label = $UI/StatusLabel
@onready var restart_btn: Button = $UI/RestartButton
@onready var undo_btn: Button = $UI/UndoButton


func _ready() -> void:
	cjk_font = _make_cjk_font()
	_apply_ui_font()
	board = XiangqiBoard.new()
	ai = XiangqiAI.new()
	restart_btn.pressed.connect(_on_restart)
	undo_btn.pressed.connect(_on_undo)
	_update_ui()
	queue_redraw()


func _make_cjk_font() -> Font:
	var font := SystemFont.new()
	font.font_names = PackedStringArray([
		"Microsoft YaHei UI", "Microsoft YaHei", "SimHei", "Noto Sans CJK SC", "Source Han Sans SC"
	])
	return font


func _apply_ui_font() -> void:
	for node in [$UI/Title, status_label, restart_btn, undo_btn, $UI/Hint]:
		node.add_theme_font_override("font", cjk_font)


func _draw() -> void:
	_draw_background()
	_draw_board()
	_draw_highlights()
	_draw_pieces()


func _draw_background() -> void:
	draw_rect(Rect2(Vector2.ZERO, size), Color(0.18, 0.14, 0.11))
	var board_rect := Rect2(
		MARGIN_X - 28, MARGIN_Y - 28,
		CELL * 8 + 56, CELL * 9 + 56
	)
	draw_rect(board_rect, Color(0.78, 0.62, 0.38))
	draw_rect(board_rect, Color(0.45, 0.28, 0.14), false, 4.0)


func _board_to_px(col: int, row: int) -> Vector2:
	return Vector2(MARGIN_X + col * CELL, MARGIN_Y + row * CELL)


func _draw_board() -> void:
	var line := Color(0.25, 0.15, 0.08)
	# 横线
	for r in range(10):
		var a := _board_to_px(0, r)
		var b := _board_to_px(8, r)
		draw_line(a, b, line, 2.0)
	# 竖线（河界断开）
	for c in range(9):
		var top := _board_to_px(c, 0)
		var mid_top := _board_to_px(c, 4)
		var mid_bot := _board_to_px(c, 5)
		var bot := _board_to_px(c, 9)
		if c == 0 or c == 8:
			draw_line(top, bot, line, 2.0)
		else:
			draw_line(top, mid_top, line, 2.0)
			draw_line(mid_bot, bot, line, 2.0)
	# 九宫斜线
	_draw_palace(3, 0)
	_draw_palace(3, 7)
	# 楚河汉界
	var river_y := (MARGIN_Y + 4 * CELL + MARGIN_Y + 5 * CELL) * 0.5
	draw_string(cjk_font, Vector2(MARGIN_X + CELL * 1.2, river_y + 8), "楚 河",
		HORIZONTAL_ALIGNMENT_LEFT, -1, 28, Color(0.35, 0.2, 0.1, 0.7))
	draw_string(cjk_font, Vector2(MARGIN_X + CELL * 5.0, river_y + 8), "汉 界",
		HORIZONTAL_ALIGNMENT_LEFT, -1, 28, Color(0.35, 0.2, 0.1, 0.7))
	# 炮/兵位记号
	for pos in [
		Vector2i(1, 2), Vector2i(7, 2), Vector2i(1, 7), Vector2i(7, 7),
		Vector2i(0, 3), Vector2i(2, 3), Vector2i(4, 3), Vector2i(6, 3), Vector2i(8, 3),
		Vector2i(0, 6), Vector2i(2, 6), Vector2i(4, 6), Vector2i(6, 6), Vector2i(8, 6),
	]:
		_draw_mark(pos.x, pos.y)


func _draw_palace(col: int, row: int) -> void:
	var line := Color(0.25, 0.15, 0.08)
	var a := _board_to_px(col, row)
	var b := _board_to_px(col + 2, row + 2)
	var c := _board_to_px(col + 2, row)
	var d := _board_to_px(col, row + 2)
	draw_line(a, b, line, 2.0)
	draw_line(c, d, line, 2.0)


func _draw_mark(col: int, row: int) -> void:
	var p := _board_to_px(col, row)
	var s := 6.0
	var c := Color(0.25, 0.15, 0.08, 0.55)
	var gaps := 3.0
	# 四角短线
	if col > 0:
		draw_line(p + Vector2(-gaps, -s), p + Vector2(-gaps, -gaps), c, 1.5)
		draw_line(p + Vector2(-s, -gaps), p + Vector2(-gaps, -gaps), c, 1.5)
		draw_line(p + Vector2(-gaps, gaps), p + Vector2(-gaps, s), c, 1.5)
		draw_line(p + Vector2(-s, gaps), p + Vector2(-gaps, gaps), c, 1.5)
	if col < 8:
		draw_line(p + Vector2(gaps, -s), p + Vector2(gaps, -gaps), c, 1.5)
		draw_line(p + Vector2(gaps, -gaps), p + Vector2(s, -gaps), c, 1.5)
		draw_line(p + Vector2(gaps, gaps), p + Vector2(gaps, s), c, 1.5)
		draw_line(p + Vector2(gaps, gaps), p + Vector2(s, gaps), c, 1.5)


func _draw_highlights() -> void:
	if last_move.has("fr"):
		var from := _board_to_px(last_move.fc, last_move.fr)
		var to := _board_to_px(last_move.tc, last_move.tr)
		draw_circle(from, PIECE_R + 4, Color(1.0, 0.85, 0.2, 0.25))
		draw_circle(to, PIECE_R + 4, Color(1.0, 0.85, 0.2, 0.35))
	if selected.x >= 0:
		var p := _board_to_px(selected.x, selected.y)
		draw_circle(p, PIECE_R + 5, Color(0.2, 0.7, 1.0, 0.35))
		draw_arc(p, PIECE_R + 5, 0, TAU, 48, Color(0.15, 0.55, 0.95), 2.5)
	for t in legal_targets:
		var p := _board_to_px(t.x, t.y)
		var occupied: int = board.board[t.y][t.x]
		if occupied != 0:
			draw_arc(p, PIECE_R + 3, 0, TAU, 40, Color(0.9, 0.2, 0.15, 0.85), 3.0)
		else:
			draw_circle(p, 8, Color(0.15, 0.55, 0.25, 0.75))


func _draw_pieces() -> void:
	for r in range(10):
		for c in range(9):
			var p: int = board.board[r][c]
			if p == 0:
				continue
			var center := _board_to_px(c, r)
			var is_red := board.piece_side(p) == XiangqiBoard.RED
			var fill := Color(0.96, 0.9, 0.78)
			var rim := Color(0.82, 0.18, 0.14) if is_red else Color(0.12, 0.12, 0.12)
			draw_circle(center + Vector2(2, 3), PIECE_R, Color(0, 0, 0, 0.25))
			draw_circle(center, PIECE_R, fill)
			draw_arc(center, PIECE_R - 1, 0, TAU, 48, rim, 3.0)
			draw_arc(center, PIECE_R - 6, 0, TAU, 40, rim, 1.2)
			var name := board.piece_name(p)
			var text_size := 26
			var text_w := cjk_font.get_string_size(name, HORIZONTAL_ALIGNMENT_LEFT, -1, text_size).x
			draw_string(cjk_font, center + Vector2(-text_w * 0.5, text_size * 0.35), name,
				HORIZONTAL_ALIGNMENT_LEFT, -1, text_size, rim)


func _gui_input(event: InputEvent) -> void:
	if game_over or ai_thinking:
		return
	if board.side_to_move != XiangqiBoard.RED:
		return
	if event is InputEventMouseButton and event.pressed and event.button_index == MOUSE_BUTTON_LEFT:
		var cell := _px_to_board(event.position)
		if cell.x < 0:
			return
		_on_cell_clicked(cell.y, cell.x)


func _px_to_board(pos: Vector2) -> Vector2i:
	var best := Vector2i(-1, -1)
	var best_d := PIECE_R + 8.0
	for r in range(10):
		for c in range(9):
			var d := pos.distance_to(_board_to_px(c, r))
			if d < best_d:
				best_d = d
				best = Vector2i(c, r)
	return best


func _on_cell_clicked(row: int, col: int) -> void:
	var p: int = board.board[row][col]
	# 已选中：尝试走子或改选
	if selected.x >= 0:
		for t in legal_targets:
			if t.x == col and t.y == row:
				_do_player_move(selected.y, selected.x, row, col)
				return
		if p != 0 and board.piece_side(p) == XiangqiBoard.RED:
			_select_piece(row, col)
		else:
			_clear_selection()
		return
	# 未选中：只能选红方
	if p != 0 and board.piece_side(p) == XiangqiBoard.RED:
		_select_piece(row, col)


func _select_piece(row: int, col: int) -> void:
	selected = Vector2i(col, row)
	legal_targets = board.get_legal_moves(row, col)
	queue_redraw()


func _clear_selection() -> void:
	selected = Vector2i(-1, -1)
	legal_targets.clear()
	queue_redraw()


func _do_player_move(fr: int, fc: int, tr: int, tc: int) -> void:
	var captured: int = board.board[tr][tc]
	board.make_move(fr, fc, tr, tc)
	last_move = {"fr": fr, "fc": fc, "tr": tr, "tc": tc}
	if captured != 0:
		captured_black.append(captured)
	_clear_selection()
	_after_move()


func _after_move() -> void:
	var result := board.game_result()
	if result != 0:
		_end_game(result)
		return
	if board.is_in_check(board.side_to_move):
		status_text = "将军！黑方思考中…" if board.side_to_move == XiangqiBoard.BLACK else "将军！红方行棋"
	else:
		status_text = "黑方思考中…" if board.side_to_move == XiangqiBoard.BLACK else "红方行棋"
	_update_ui()
	queue_redraw()
	if board.side_to_move == XiangqiBoard.BLACK and not game_over:
		ai_thinking = true
		# 下一帧再算，避免卡住点击反馈
		await get_tree().process_frame
		await get_tree().process_frame
		_ai_move()


func _ai_move() -> void:
	if game_over:
		ai_thinking = false
		return
	var move := ai.choose_move(board)
	ai_thinking = false
	if move.is_empty():
		_end_game(XiangqiBoard.RED)
		return
	var captured: int = board.board[move.tr][move.tc]
	board.make_move(move.fr, move.fc, move.tr, move.tc)
	last_move = move
	if captured != 0:
		captured_red.append(captured)
	_after_move()


func _end_game(winner: int) -> void:
	game_over = true
	ai_thinking = false
	if winner == XiangqiBoard.RED:
		status_text = "红方胜利！"
	else:
		status_text = "黑方胜利！"
	_update_ui()
	queue_redraw()


func _on_restart() -> void:
	board.reset()
	selected = Vector2i(-1, -1)
	legal_targets.clear()
	last_move.clear()
	captured_red.clear()
	captured_black.clear()
	game_over = false
	ai_thinking = false
	status_text = "红方行棋"
	_update_ui()
	queue_redraw()


func _on_undo() -> void:
	if ai_thinking or board.history.is_empty():
		return
	# 若轮到红方，说明黑方刚走完，悔两步；若轮到黑方，悔一步
	var steps := 2 if board.side_to_move == XiangqiBoard.RED and board.history.size() >= 2 else 1
	# 开局后红方走完等待 AI 时 history=1 且 side=BLACK
	if board.side_to_move == XiangqiBoard.BLACK:
		steps = 1
	for _i in range(steps):
		if board.history.is_empty():
			break
		var rec: Dictionary = board.history.back()
		board.undo_move()
		if rec.captured != 0:
			if rec.side == XiangqiBoard.RED and not captured_black.is_empty():
				captured_black.pop_back()
			elif rec.side == XiangqiBoard.BLACK and not captured_red.is_empty():
				captured_red.pop_back()
	game_over = false
	ai_thinking = false
	last_move.clear()
	if not board.history.is_empty():
		var h: Dictionary = board.history.back()
		last_move = {"fr": h.fr, "fc": h.fc, "tr": h.tr, "tc": h.tc}
	_clear_selection()
	status_text = "红方行棋"
	_update_ui()
	queue_redraw()


func _update_ui() -> void:
	status_label.text = status_text
	undo_btn.disabled = board.history.is_empty() or ai_thinking
