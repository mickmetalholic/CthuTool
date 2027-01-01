-- WezTerm 配置
-- 文档: https://wezterm.org/config/files.html
local wezterm = require 'wezterm'
local act = wezterm.action

local config = wezterm.config_builder()

-- ── 外观 ────────────────────────────────────────────────
config.color_scheme = 'Tokyo Night'
config.font = wezterm.font_with_fallback {
  -- 已安装的 Nerd Font（图标/补丁字符）
  { family = 'FiraCode Nerd Font', harfbuzz_features = { 'calt=1', 'liga=1' } },
  -- 中文回退
  'Microsoft YaHei',
}
config.font_size = 14.0

-- Win11 亚克力半透明背景
config.window_background_opacity = 0.85
config.win32_system_backdrop = 'Acrylic'

-- 隐藏标题栏，保留可缩放边框（关闭按钮在标签栏里）
config.window_decorations = 'INTEGRATED_BUTTONS|RESIZE'
config.window_padding = { left = 10, right = 10, top = 10, bottom = 10 }
config.default_cursor_style = 'SteadyBlock'

-- 渲染器：稳定版 WebGpu 在 Windows 有损伤区域不重绘的 bug（内容区左上角灰块），用默认 OpenGL
config.front_end = 'OpenGL'

-- 非活动窗格调暗，一眼看出焦点在哪
config.inactive_pane_hsb = { saturation = 0.85, brightness = 0.6 }

-- 标签栏兼作标题栏（拖动区 + 窗口按钮），必须常驻，勿设 hide_tab_bar_if_only_one_tab
config.use_fancy_tab_bar = true
config.tab_max_width = 32
-- chrome 全部融入 Tokyo Night 底色，弱化边框感
config.window_frame = {
  font = wezterm.font { family = 'FiraCode Nerd Font', weight = 'Bold' },
  font_size = 9.0,
  active_titlebar_bg = '#1a1b26',
  inactive_titlebar_bg = '#16161e',
}
config.colors = {
  -- 蓝色块状光标 + 配套选中色 / 分隔线
  cursor_bg = '#7aa2f7',
  cursor_fg = '#1a1b26',
  cursor_border = '#7aa2f7',
  selection_bg = '#33467c',
  split = '#3b4261',
  tab_bar = {
    active_tab = { bg_color = '#1a1b26', fg_color = '#c0caf5' },
    inactive_tab = { bg_color = '#16161e', fg_color = '#565f89' },
    inactive_tab_hover = { bg_color = '#292e42', fg_color = '#c0caf5' },
    new_tab = { bg_color = '#1a1b26', fg_color = '#565f89' },
    new_tab_hover = { bg_color = '#292e42', fg_color = '#c0caf5' },
  },
}
-- 窗口按钮样式：稳定版 Windows 构建不含 MacOsNative（会报错），Gnome=三个纯色小圆点最低调
config.integrated_title_button_style = 'Gnome'
config.integrated_title_buttons = { 'Hide', 'Maximize', 'Close' }

-- 回滚行数
config.scrollback_lines = 10000

-- ── Powerline 风格标签与状态栏 ───────────────────────────
-- 直接用 Nerd Font 私有区码点，不依赖 wezterm.nerdfonts 表（稳定版可能缺失）
local function glyph(code) return utf8.char(code) end
local PILL_L = glyph(0xe0b6) -- 左半圆
local PILL_R = glyph(0xe0b4) -- 右半圆
local I_PWSH = glyph(0xf086a)
local I_BASH = glyph(0xe795)
local I_LINUX = glyph(0xe712)
local I_WIN = glyph(0xe70f)
local I_SSH = glyph(0xf233)
local I_PY = glyph(0xe73c)
local I_NODE = glyph(0xe718)
local I_TERM = glyph(0xf120)
local I_CLOCK = glyph(0xf0954)
local I_BATT = glyph(0xf0079)

local function process_icon(proc)
  proc = (proc or ''):lower()
  if proc:find 'pwsh' or proc:find 'powershell' then return I_PWSH
  elseif proc:find 'bash' then return I_BASH
  elseif proc:find 'wsl' or proc:find 'ubuntu' or proc:find 'linux' then return I_LINUX
  elseif proc:find 'ssh' then return I_SSH
  elseif proc:find 'python' then return I_PY
  elseif proc:find 'node' then return I_NODE
  elseif proc:find 'cmd' then return I_WIN
  end
  return I_TERM
end

wezterm.on('format-tab-title', function(tabs, tab, _panes, _cfg, hover, _max)
  local TITLEBAR = tab.is_active and '#1a1b26' or '#16161e'
  local TAB_BG = (tab.is_active or hover) and '#292e42' or '#16161e'
  local FG = tab.is_active and '#c0caf5' or '#565f89'
  local ACCENT = '#7aa2f7'

  -- 稳定版中 active_pane 可能为 nil，依事件第三参 panes 逐层回退
  local pane = tab.active_pane
  if not pane and tab.panes then pane = tab.panes[1] end
  if not pane and _panes then pane = _panes[1] end
  local title = tab.tab_title
  if (not title or #title == 0) and pane then title = pane.title end
  title = title or 'tab'
  local proc_icon = I_TERM
  if pane and pane.foreground_process_name then
    proc_icon = process_icon(pane.foreground_process_name)
  end

  return wezterm.format {
    { Background = { Color = TITLEBAR } },
    { Foreground = { Color = TAB_BG } },
    { Text = PILL_L },
    { Background = { Color = TAB_BG } },
    { Foreground = { Color = ACCENT } },
    { Attribute = { Intensity = 'Bold' } },
    { Text = ' ' .. proc_icon },
    { Foreground = { Color = FG } },
    { Text = ' ' .. title .. ' ' },
    { Foreground = { Color = TAB_BG } },
    { Text = PILL_R },
  }
end)

-- 右下角状态栏：日期 · 电量 · 时间
wezterm.on('update-right-status', function(window, _pane)
  local battery = ''
  for _, b in ipairs(wezterm.battery_info()) do
    battery = I_BATT .. string.format('%d%% ', math.floor(b.state_of_charge * 100))
  end
  window:set_right_status(wezterm.format {
    { Background = { Color = '#1a1b26' } },
    -- 稳定版 wezterm.format 每个元素只允许一个键，不能合并 Foreground+Attribute
    { Foreground = { Color = '#565f89' } },
    { Attribute = { Intensity = 'Bold' } },
    { Text = '  ' .. wezterm.strftime '%m-%d %a' .. '  ' },
    { Foreground = { Color = '#7aa2f7' } },
    { Text = battery .. I_CLOCK .. '  ' .. wezterm.strftime '%H:%M' .. '  ' },
  })
end)

-- ── 默认 Shell 与启动菜单 ───────────────────────────────
config.default_prog = { 'pwsh.exe', '-NoLogo' }
config.launch_menu = {
  { label = 'PowerShell 7', args = { 'pwsh.exe', '-NoLogo' } },
  { label = 'Git Bash', args = { (os.getenv('ProgramFiles') or 'C:\\Program Files') .. '\\Git\\bin\\bash.exe', '-i', '-l' } },
  { label = 'WSL Ubuntu', args = { 'wsl.exe', '~' } },
  { label = 'CMD', args = { 'cmd.exe' } },
}

-- ── 快捷键 ──────────────────────────────────────────────
config.keys = {
  -- 分屏: Ctrl+Shift+D 左右分 / Ctrl+Shift+E 上下分
  { key = 'd', mods = 'CTRL|SHIFT', action = act.SplitHorizontal { domain = 'CurrentPaneDomain' } },
  { key = 'e', mods = 'CTRL|SHIFT', action = act.SplitVertical { domain = 'CurrentPaneDomain' } },
  -- Alt+方向键 在窗格间跳转
  { key = 'LeftArrow',  mods = 'ALT', action = act.ActivatePaneDirection 'Left' },
  { key = 'RightArrow', mods = 'ALT', action = act.ActivatePaneDirection 'Right' },
  { key = 'UpArrow',    mods = 'ALT', action = act.ActivatePaneDirection 'Up' },
  { key = 'DownArrow',  mods = 'ALT', action = act.ActivatePaneDirection 'Down' },
  -- Ctrl+Shift+W 关闭当前窗格
  { key = 'w', mods = 'CTRL|SHIFT', action = act.CloseCurrentPane { confirm = true } },
  -- Ctrl+Tab / Ctrl+Shift+Tab 切换标签
  { key = 'Tab', mods = 'CTRL', action = act.ActivateTabRelative(1) },
  { key = 'Tab', mods = 'CTRL|SHIFT', action = act.ActivateTabRelative(-1) },
  -- Ctrl+Shift+Enter 当前窗格最大化/还原
  { key = 'Enter', mods = 'CTRL|SHIFT', action = act.TogglePaneZoomState },
  -- Ctrl+Shift+R 重载配置
  { key = 'r', mods = 'CTRL|SHIFT', action = act.ReloadConfiguration },
}

return config
