--!strict
local function redPixel(): Image?
    local pixel = buffer.create(4)
    buffer.writeu8(pixel, 0, 255)
    buffer.writeu8(pixel, 3, 255)
    return Image.fromPixels(1, 1, pixel)
end

local function firstScene(file: RiveFile): Artboard<ViewModel?>?
    local first = file.artboardNames[1]
    if not first then return nil end
    return file:artboard(first)
end

return { redPixel = redPixel, firstScene = firstScene }
