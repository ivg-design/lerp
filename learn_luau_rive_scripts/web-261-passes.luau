--!strict
type Layered = { source: Input<Artboard>, scene: Artboard? }

local function init(self: Layered, context: Context): boolean
    self.scene = self.source:instance()
    return self.scene ~= nil
end

local function advance(self: Layered, seconds: number): boolean
    local scene = self.scene
    return scene ~= nil and scene:advance(seconds)
end

local function draw(self: Layered, renderer: Renderer)
    local scene = self.scene
    if not scene then return end
    for _, pass in scene:drawingPasses() do
        renderer:save()
        if pass < 0 then renderer:modulateOpacity(0.5) end
        scene:drawPass(renderer, pass)
        renderer:restore()
    end
end

return function(): Node<Layered>
    return { source = late(), scene = nil, init = init, advance = advance, draw = draw }
end
