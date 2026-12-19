class_name XiangqiBoard
extends RefCounted

## 棋子编码：正数红方，负数黑方
## 1帅 2仕 3相 4马 5车 6炮 7兵
const GENERAL := 1
const ADVISOR := 2
const ELEPHANT := 3
const HORSE := 4
const CHARIOT := 5
const CANNON := 6
const SOLDIER := 7

const RED := 1
const BLACK := -1

const PIECE_NAMES := {
	GENERAL: {RED: "帅", BLACK: "将"},
	ADVISOR: {RED: "仕", BLACK: "士"},
	ELEPHANT: {RED: "相", BLACK: "象"},
	HORSE: {RED: "马", BLACK: "馬"},
	CHARIOT: {RED: "车", BLACK: "車"},
	CANNON: {RED: "炮", BLACK: "砲"},
	SOLDIER: {RED: "兵", BLACK: "卒"},
}

const PIECE_VALUE := {
	GENERAL: 10000,
	ADVISOR: 20,
	ELEPHANT: 20,
	HORSE: 45,
	CANNON: 45,
	CHARIOT: 90,
	SOLDIER: 10,
}

## board[row][col]，row 0 为黑方底线，row 9 为红方底线
var board: Array = []
var side_to_move: int = RED
var history: Array = []


func _init() -> void:
	reset()


func reset() -> void:
	board = []
	for _r in range(10):
		board.append([0, 0, 0, 0, 0, 0, 0, 0, 0])
	# 黑方
	_set_row(0, [-CHARIOT, -HORSE, -ELEPHANT, -ADVISOR, -GENERAL, -ADVISOR, -ELEPHANT, -HORSE, -CHARIOT])
	board[2][1] = -CANNON
	board[2][7] = -CANNON
	for c in [0, 2, 4, 6, 8]:
		board[3][c] = -SOLDIER
	# 红方
	for c in [0, 2, 4, 6, 8]:
		board[6][c] = SOLDIER
	board[7][1] = CANNON
	board[7][7] = CANNON
	_set_row(9, [CHARIOT, HORSE, ELEPHANT, ADVISOR, GENERAL, ADVISOR, ELEPHANT, HORSE, CHARIOT])
	side_to_move = RED
	history.clear()


func _set_row(row: int, pieces: Array) -> void:
	for c in range(9):
		board[row][c] = pieces[c]


func clone() -> XiangqiBoard:
	var b := XiangqiBoard.new()
	b.board = []
	for r in range(10):
		b.board.append(board[r].duplicate())
	b.side_to_move = side_to_move
	b.history = history.duplicate(true)
	return b


func piece_type(p: int) -> int:
	return abs(p)


func piece_side(p: int) -> int:
	return RED if p > 0 else BLACK


func piece_name(p: int) -> String:
	if p == 0:
		return ""
	return PIECE_NAMES[piece_type(p)][piece_side(p)]


func in_bounds(row: int, col: int) -> bool:
	return row >= 0 and row < 10 and col >= 0 and col < 9


func in_palace(row: int, col: int, side: int) -> bool:
	if col < 3 or col > 5:
		return false
	if side == RED:
		return row >= 7 and row <= 9
	return row >= 0 and row <= 2


## 查找指定一方帅/将的位置；Vector2i 是 Godot 内置的二维整型向量（x/y 为 int）
## 返回 Vector2i(col, row)；未找到则返回 (-1, -1)
func find_general(side: int) -> Vector2i:
	var target := GENERAL * side  # 红方为正、黑方为负
	for r in range(10):
		for c in range(9):
			if board[r][c] == target:
				return Vector2i(c, r)
	return Vector2i(-1, -1)


## 判断两点之间的直线路径是否畅通（不含起终点本身）
## 仅支持同行或同列；斜线直接返回 false
func path_clear(r1: int, c1: int, r2: int, c2: int) -> bool:
	if r1 == r2:  # 同一行：沿列方向扫描中间格子
		var step := 1 if c2 > c1 else -1
		var c := c1 + step
		while c != c2:
			if board[r1][c] != 0:
				return false
			c += step
		return true
	if c1 == c2:  # 同一列：沿行方向扫描中间格子
		var step := 1 if r2 > r1 else -1
		var r := r1 + step
		while r != r2:
			if board[r][c1] != 0:
				return false
			r += step
		return true
	return false  # 非直线，路径无效


## 统计两点之间直线路径上的棋子数量（不含起终点）；用于炮隔子打等规则
## 仅支持同行或同列；斜线时保持 n=0
func count_between(r1: int, c1: int, r2: int, c2: int) -> int:
	var n := 0
	if r1 == r2:  # 同一行：沿列方向计数中间棋子
		var step := 1 if c2 > c1 else -1
		var c := c1 + step
		while c != c2:
			if board[r1][c] != 0:
				n += 1
			c += step
	elif c1 == c2:  # 同一列：沿行方向计数中间棋子
		var step := 1 if r2 > r1 else -1
		var r := r1 + step
		while r != r2:
			if board[r][c1] != 0:
				n += 1
			r += step
	return n


## 判断是否“将帅照面”：同列且中间无子（象棋禁手，走子后若成立则该着非法）
func generals_facing() -> bool:
	var red_g := find_general(RED)
	var black_g := find_general(BLACK)
	if red_g.x < 0 or black_g.x < 0:  # 缺帅/将（异常局面）
		return false
	if red_g.x != black_g.x:  # 不同列，不可能照面
		return false
	return count_between(red_g.y, red_g.x, black_g.y, black_g.x) == 0


## 判断指定一方是否被将军：敌方有子能攻击己方帅/将，或将帅照面
func is_in_check(side: int) -> bool:
	var g := find_general(side)
	if g.x < 0:  # 帅/将已不在盘上，视为被将死/异常
		return true
	var enemy := -side
	for r in range(10):
		for c in range(9):
			var p: int = board[r][c]
			if p != 0 and piece_side(p) == enemy:
				if _can_attack(r, c, g.y, g.x):  # 敌子能打到帅/将
					return true
	if generals_facing():  # 照面也算被将军
		return true
	return false


## 不考虑己方被将军，仅按棋子走法判断能否攻击目标格
func _can_attack(fr: int, fc: int, tr: int, tc: int) -> bool:
	var p: int = board[fr][fc]
	if p == 0:
		return false
	var t: int = piece_type(p)
	var side: int = piece_side(p)
	var target: int = board[tr][tc]
	if target != 0 and piece_side(target) == side:
		return false
	var dr := tr - fr
	var dc := tc - fc
	match t:
		GENERAL:
			if not in_palace(tr, tc, side):
				return false
			return abs(dr) + abs(dc) == 1
		ADVISOR:
			if not in_palace(tr, tc, side):
				return false
			return abs(dr) == 1 and abs(dc) == 1
		ELEPHANT:
			if abs(dr) != 2 or abs(dc) != 2:
				return false
			if board[fr + int(dr / 2.0)][fc + int(dc / 2.0)] != 0:
				return false
			if side == RED and tr < 5:
				return false
			if side == BLACK and tr > 4:
				return false
			return true
		HORSE:
			if not ((abs(dr) == 2 and abs(dc) == 1) or (abs(dr) == 1 and abs(dc) == 2)):
				return false
			var block_r := fr
			var block_c := fc
			if abs(dr) == 2:
				block_r = fr + signi(dr)
			else:
				block_c = fc + signi(dc)
			return board[block_r][block_c] == 0
		CHARIOT:
			if dr != 0 and dc != 0:
				return false
			return path_clear(fr, fc, tr, tc)
		CANNON:
			if dr != 0 and dc != 0:
				return false
			var between := count_between(fr, fc, tr, tc)
			if target == 0:
				return between == 0
			return between == 1
		SOLDIER:
			if side == RED:
				if dr == -1 and dc == 0:
					return true
				if fr <= 4 and dr == 0 and abs(dc) == 1:
					return true
			else:
				if dr == 1 and dc == 0:
					return true
				if fr >= 5 and dr == 0 and abs(dc) == 1:
					return true
			return false
	return false


## 生成伪合法着法（只按棋子走法，不含走后被将军校验）；目标格为空或敌子可走
## 返回 Array[Vector2i]，每项为 (col, row)
func get_pseudo_moves(row: int, col: int) -> Array[Vector2i]:
	var moves: Array[Vector2i] = []
	var p: int = board[row][col]
	if p == 0:
		return moves
	var t := piece_type(p)
	var side := piece_side(p)
	match t:
		GENERAL:  # 帅/将：九宫内纵横各一格
			var dirs: Array[Vector2i] = [Vector2i(0, -1), Vector2i(0, 1), Vector2i(-1, 0), Vector2i(1, 0)]
			for d in dirs:
				var nr: int = row + d.y
				var nc: int = col + d.x
				if in_bounds(nr, nc) and in_palace(nr, nc, side):
					var tgt: int = board[nr][nc]
					if tgt == 0 or piece_side(tgt) != side:
						moves.append(Vector2i(nc, nr))
		ADVISOR:  # 仕/士：九宫内斜走一格
			var dirs2: Array[Vector2i] = [Vector2i(-1, -1), Vector2i(-1, 1), Vector2i(1, -1), Vector2i(1, 1)]
			for d in dirs2:
				var nr: int = row + d.y
				var nc: int = col + d.x
				if in_bounds(nr, nc) and in_palace(nr, nc, side):
					var tgt: int = board[nr][nc]
					if tgt == 0 or piece_side(tgt) != side:
						moves.append(Vector2i(nc, nr))
		ELEPHANT:  # 相/象：田字飞，不过河；象眼有子则蹩住
			var dirs3: Array[Vector2i] = [Vector2i(-2, -2), Vector2i(-2, 2), Vector2i(2, -2), Vector2i(2, 2)]
			for d in dirs3:
				var nr: int = row + d.y
				var nc: int = col + d.x
				if not in_bounds(nr, nc):
					continue
				if side == RED and nr < 5:  # 红相不过河
					continue
				if side == BLACK and nr > 4:  # 黑象不过河
					continue
				if board[row + int(d.y / 2.0)][col + int(d.x / 2.0)] != 0:  # 象眼
					continue
				var tgt: int = board[nr][nc]
				if tgt == 0 or piece_side(tgt) != side:
					moves.append(Vector2i(nc, nr))
		HORSE:  # 马：日字；马腿有子则蹩马
			var horse_moves: Array[Vector2i] = [
				Vector2i(-1, -2), Vector2i(1, -2), Vector2i(-1, 2), Vector2i(1, 2),
				Vector2i(-2, -1), Vector2i(-2, 1), Vector2i(2, -1), Vector2i(2, 1),
			]
			for dest in horse_moves:
				var block_r: int = row
				var block_c: int = col
				if abs(dest.y) == 2:  # 先纵后横：马腿在纵向邻格
					block_r = row + signi(dest.y)
				else:  # 先横后纵：马腿在横向邻格
					block_c = col + signi(dest.x)
				if not in_bounds(block_r, block_c) or board[block_r][block_c] != 0:
					continue
				var nr: int = row + dest.y
				var nc: int = col + dest.x
				if not in_bounds(nr, nc):
					continue
				var tgt: int = board[nr][nc]
				if tgt == 0 or piece_side(tgt) != side:
					moves.append(Vector2i(nc, nr))
		CHARIOT, CANNON:  # 车：纵横畅通；炮：空走同车，吃子需隔一子（炮架）
			var dirs4: Array[Vector2i] = [Vector2i(0, -1), Vector2i(0, 1), Vector2i(-1, 0), Vector2i(1, 0)]
			for d in dirs4:
				var nr: int = row + d.y
				var nc: int = col + d.x
				var jumped := false  # 炮是否已越过炮架
				while in_bounds(nr, nc):
					var tgt: int = board[nr][nc]
					if t == CHARIOT:
						if tgt == 0:
							moves.append(Vector2i(nc, nr))
						else:
							if piece_side(tgt) != side:
								moves.append(Vector2i(nc, nr))  # 吃敌子后停止
							break
					else:  # CANNON
						if not jumped:
							if tgt == 0:
								moves.append(Vector2i(nc, nr))  # 未隔子：只能走空位
							else:
								jumped = true  # 遇到炮架，之后只能隔吃
						else:
							if tgt != 0:
								if piece_side(tgt) != side:
									moves.append(Vector2i(nc, nr))  # 隔子打敌
								break
					nr += d.y
					nc += d.x
		SOLDIER:  # 兵/卒：未过河只前进；过河后可左右平移
			var forward: int = -1 if side == RED else 1
			var nr: int = row + forward
			var nc: int = col
			if in_bounds(nr, nc):
				var tgt: int = board[nr][nc]
				if tgt == 0 or piece_side(tgt) != side:
					moves.append(Vector2i(nc, nr))
			var crossed := (side == RED and row <= 4) or (side == BLACK and row >= 5)
			if crossed:
				for dc in [-1, 1]:
					nr = row
					nc = col + int(dc)
					if in_bounds(nr, nc):
						var tgt2: int = board[nr][nc]
						if tgt2 == 0 or piece_side(tgt2) != side:
							moves.append(Vector2i(nc, nr))
	return moves


## 生成真正合法着法：在伪合法着法上过滤，走后己方不能被将军
## 仅当该格棋子属于当前行棋方时才返回着法
func get_legal_moves(row: int, col: int) -> Array[Vector2i]:
	var legal: Array[Vector2i] = []
	var p: int = board[row][col]
	if p == 0 or piece_side(p) != side_to_move:
		return legal
	for m in get_pseudo_moves(row, col):
		if _is_legal_move(row, col, m.y, m.x):
			legal.append(m)
	return legal


## 试走校验：临时落子后检查己方是否被将军，再还原棋盘
## fr/fc 起点行列，tr/tc 终点行列
func _is_legal_move(fr: int, fc: int, tr: int, tc: int) -> bool:
	var moving: int = board[fr][fc]
	var captured: int = board[tr][tc]
	board[tr][tc] = moving
	board[fr][fc] = 0
	var ok := not is_in_check(piece_side(moving))
	board[fr][fc] = moving  # 还原
	board[tr][tc] = captured
	return ok


## 枚举指定一方全部合法着法；side 为 0 时用当前 side_to_move
## 每项为字典 {fr, fc, tr, tc}（起点/终点行列）；临时改 side_to_move 后会还原
func get_all_legal_moves(side: int = 0) -> Array:
	var moves: Array = []
	var s := side if side != 0 else side_to_move
	var saved := side_to_move
	side_to_move = s  # get_legal_moves 依赖当前行棋方
	for r in range(10):
		for c in range(9):
			var p: int = board[r][c]
			if p != 0 and piece_side(p) == s:
				for m in get_legal_moves(r, c):
					moves.append({"fr": r, "fc": c, "tr": m.y, "tc": m.x})
	side_to_move = saved
	return moves


## 执行走子（不做合法性校验）：落子、记入 history、切换行棋方
## 返回着法记录字典 {fr,fc,tr,tc,moving,captured,side}，供悔棋还原
func make_move(fr: int, fc: int, tr: int, tc: int) -> Dictionary:
	var moving: int = board[fr][fc]
	var captured: int = board[tr][tc]
	var record := {
		"fr": fr, "fc": fc, "tr": tr, "tc": tc,
		"moving": moving, "captured": captured, "side": side_to_move
	}
	board[tr][tc] = moving
	board[fr][fc] = 0
	history.append(record)
	side_to_move = -side_to_move
	return record


## 悔棋：弹出 history 末条记录，还原棋子与行棋方；无历史则返回 false
func undo_move() -> bool:
	if history.is_empty():
		return false
	var record: Dictionary = history.pop_back()
	board[record.fr][record.fc] = record.moving
	board[record.tr][record.tc] = record.captured
	side_to_move = record.side
	return true


## 局面评估分（红方为正、黑方为负）：子力 + 过河兵/中路位置加成 ± 被将军惩罚
func evaluate() -> int:
	var score := 0
	for r in range(10):
		for c in range(9):
			var p: int = board[r][c]
			if p == 0:
				continue
			var v: int = PIECE_VALUE[piece_type(p)]
			# 过河兵加分
			if piece_type(p) == SOLDIER:
				if piece_side(p) == RED and r <= 4:
					v += 8
				elif piece_side(p) == BLACK and r >= 5:
					v += 8
			# 马/炮/车越靠近中路（c=4）粗略加分
			if piece_type(p) in [HORSE, CANNON, CHARIOT]:
				v += maxi(0, 4 - abs(c - 4))
			score += v * piece_side(p)  # 红方加分、黑方减分
	# 被将军：对红扣分、对黑则抬高红方分
	if is_in_check(RED):
		score -= 15
	if is_in_check(BLACK):
		score += 15
	return score


## 终局判定：0 进行中；RED 红胜；BLACK 黑胜
## 当前方无合法着法则对方胜；缺帅/将则对方胜
func game_result() -> int:
	var moves := get_all_legal_moves(side_to_move)
	if moves.is_empty():
		return -side_to_move  # 无棋可走：对方获胜（将死或困毙）
	if find_general(RED).x < 0:
		return BLACK
	if find_general(BLACK).x < 0:
		return RED
	return 0
