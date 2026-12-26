type Surface = { instances: MeshInstances, paint: Paint, target: GPUTarget? }

local function init(self: Surface, context: Context): boolean
    self.instances:resize(2)
    self.instances:set(0, Mat2D.identity())
    self.instances:set(1, Mat2D.withTranslation(Vector.xy(30, 0)), 0.5)
    self.paint.blendMode = "additive"
    self.paint.gradientTransform = Mat2D.identity()
    self.target = context:gpuTarget()
    return true
end

local function draw(self: Surface, renderer: Renderer)
    renderer:save()
    renderer:modulateColor(Color.rgba(255, 255, 255, 255))
    renderer:modulateOpacity(0.75)
    renderer:setColorModulation(Color.rgba(255, 255, 255, 255))
    renderer:restore()
    -- target may be nil; a view is read again each frame and may also be nil.
    local target = self.target
    if target then
        local view = target.view
        if view then print(target.width, target.height, target.sampleCount) end
    end
end

return function(): Node<Surface>
    return { instances = MeshInstances(0), paint = Paint.new(), target = nil, init = init, draw = draw }
end
