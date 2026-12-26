type Label = { text: Text }

local function init(self: Label, context: Context): boolean
    local font = context:font("course-font")
    if not font then return false end
    self.text:append("Hello, Rive", { font = font, size = 28, paint = Paint.new() })
    self.text.sizing = "fixed"
    self.text.maxWidth = 280
    self.text.maxHeight = 100
    self.text.align = "start"
    self.text.wordBreak = "normal"
    local x, top, bottom = self.text:caret(1)
    if x and top and bottom then print(x, top, bottom) end
    return true
end

local function draw(self: Label, renderer: Renderer)
    self.text:draw(renderer)
end

return function(): Node<Label>
    return { text = Text.new(), init = init, draw = draw }
end
