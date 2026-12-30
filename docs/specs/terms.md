# terms
word | meaning
project | one saved work: root component `/` + settings
operator, node | one processing step in a network: type, name, parameters, connectors, flags. Type = `<name><FAMILY>`
family | what an operator puts out: TOP image, CHOP channels, SOP geometry on the processor, POP point sets on the graphics card, DAT text or table, MAT material, COMP component
component | operator that contains a network; its connectors come from the In and Out operators inside
network | operators + wires inside one component
wire | connection from an output connector to an input connector of the same family
connector | numbered place for wires, inputs left, outputs right, from 0; 3D object and panel COMPs also one on top and one at the bottom for parent-child order
path | `/a/b` from the root, `b` beside, `..` one level up
parameter | named setting of an operator; `page` = tab of the parameter dialog
parameter mode | what sets it: constant, expression, export (a channel or table drives it), bind (same value as a master, both ways)
pulse | parameter without a lasting value: fires once
sequence, block | repeated set of parameters, one set
custom parameter | parameter a person added to a component
cook | compute the outputs of an operator; happens only when something asks for them and something they depend on has changed
frame | one step of the program
frame rate | frames per second; of a time component: parameter `rate`
sample rate | samples per second of CHOP data; never the frame rate unless said
absolute time | time since the start, does not jump; `timeline` = play range of a component with start, end, rate, playing, loop
channel, sample, start, end | CHOP data: named row of numbers, one number, index of the first and last
time slice | samples between the previous cooked frame and this one; a CHOP that puts out only those is time sliced
extend | what channels return before their first and after their last sample; for images: beyond the edge
row, column, cell | parts of a table DAT; text DAT = no table
flags | viewer, viewer active, clone immune, bypass, lock, display, render, pickable, export, cooking, current, selected, expose
clone | component that follows a master; replicator = makes one copy per row or count
viewer | picture of an operator's output
