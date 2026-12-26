--!strict
-- The caller supplies a renderable 3D view and the depth of its selected mip.
local function colorSlice(context: Context, view: GPUTextureView, depth: number, index: number): ColorAttachment?
    local features = context:features()
    if not (features.texture3D and features.depthSlice) then return nil end
    if index % 1 ~= 0 or index < 0 or index >= depth then return nil end
    return { view = view, depthSlice = index, storeOp = "store" }
end

return { colorSlice = colorSlice }
