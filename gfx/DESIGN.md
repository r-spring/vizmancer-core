# gfx design
scope=offscreen Vulkan 1.3; public API=INTERFACES.md##gfx; lang=Rattle dialect(Rust), proof-checked; clib=vulkan+libc(memcpy,bcopy)
## rules
R1 no raw pointers/transmute/MaybeUninit/fn-ptr/union anywhere: raw-ptr code needs hand separation-logic proof. FFI args = ints, repr(C) structs, `&T`,`&mut T`,`&[T]` only
R2 null ptr arg/field that is always null = `Nil` (`#[repr(usize)] #[derive(Clone,Copy)] pub enum Nil{Nil=0}`); maybe-null = `Option<&'a T>`
R3 C `count,ptr` trailing pair in struct = `count:u32, ptr:&'a [T]` as LAST field (Rattle slice = addr,len; C ignores trailing len). non-trailing array = `&'a [T;N]` or single `&'a T` with count 1
R4 slice as fn param = 2 C args (addr,len): only where C has exactly that: memcpy(dst:usize,src:&[u8]) bcopy(src:usize,dst:&mut [u8])
R5 handles = `#[derive(Clone,Copy)] #[repr(C)] pub struct Image(u64)`, field private to vk.rt: elsewhere only `null()` or a value Vulkan returned. mapped memory = `Mapped{addr,len}` likewise; poke/peek bounds-check it
R6 extern block private in vk.rt, `unsafe extern "C"{ safe fn .. }`; each wrapped by same-named-in-snake pub(crate) fn; no callbacks (verdict refuses extern "C" fn pointers) => no debug messenger; validation output=layer default log
R7 no RefCell; Cell only for Copy; no closures capturing &mut; no dyn; no iterator chains; plain loops+match; no match guards; no nested fn generics; no `?` inside closures
R8 no panic on bad input: check every length/limit, return Fail; arithmetic on user sizes in u64; no index w/o bound known
R9 `println!` never in src
R10 std API must exist in rattle/library (grep it) not just in Rust
R11 types owning Vulkan objects: struct with Rc<Dev> + raw handles + `impl Drop`; destroy null handle ok (Vulkan ignores 0)
R12 crate is !Send by Rc; external sync rule of Vulkan holds by &mut self on Gpu
R13 origin: row 0 = bottom row, uv(0,0)=bottom-left; Vulkan row 0 = v 0, so gfx never flips
## files
lib.rt   attrs `#![dialect(Rust)] #![targets("x86_64-linux")]`; mods; Fail,Fmt,E_*; re-export Gpu Tex Pass
vk.rt    consts,structs,extern,wrappers (names: CamelCase of Vk name sans Vk; fields snake_case, same order as C)
spirv.rt pub fn check(words:&[u32],model:u32)->Result<(),Fail>; fits(words,n_tex,ubo:bool): capabilities in {Matrix,Shader,ImageQuery,DerivativeControl}, set 0, binding<=n_tex, binding 0 iff ubo
dev.rt   Dev,HostBuf,Img
batch.rt Batch
gpu.rt   Gpu Tex Pass
## lib.rt
E_ARG=1 bad argument; E_DEVICE=2 no usable device/loader; E_SPIRV=3; E_LIMIT=4 device limit; E_LOST=5 gpu unusable after earlier failure; code<0 = VkResult
fn fail(code:i32,msg:&str)->Fail  pub(crate)
fn vkr(r:i32,what:&str)->Result<(),Fail> pub(crate): r==0 ok else Fail{r,"what: VkResult r"}
Fmt: 15 kinds, discriminant=project number 1..15 (`num()`): R8 R16 R16f R32f Rg8 Rg16 Rg16f Rg32f Rgba8 Rgba16 Rgba16f Rgba32f Rgb10a2 Rg11b10f Rgba8Srgb; R16/Rg16/Rgba16=UNORM; packed: red in lowest bits (VK A2B10G10R10_UNORM, B10G11R11_UFLOAT); bytes()=per texel; code()=VkFormat
Caps{sample,filter_linear,render,blend} per device; Swz{R,G,B,A,Zero,One}
## dev.rt
pub(crate) struct Dev{instance,pd,device,queue,family:u32,max_dim:u32,max_ubo:u32,ubo_align:u64,max_tex:u32,mem:PhysicalDeviceMemoryProperties} Drop: device_wait_idle, destroy device, instance; also destroys instance if device creation fails
Dev::new(validate:bool)->Result<Rc<Dev>,Fail>  // VK_LAYER_KHRONOS_validation iff validate, missing layer=>Fail; pick pd api>=1.3 with GRAPHICS queue; rank discrete>integrated>virtual>cpu>other; enable dynamicRendering+synchronization2 (mandatory in 1.3, no query)
HostBuf{dev:Rc<Dev>,buf:Buffer,mem:DeviceMemory,map:Option<Mapped>,size:u64}  HostBuf::new(dev:&Rc<Dev>,size:u64,usage:u32,cached:bool)->Result<HostBuf,Fail> // HOST_VISIBLE|HOST_COHERENT, prefer +CACHED if cached; persistently mapped; Drop unmaps+frees
h.write(off:u64,data:&[u8])->Result<(),Fail>  h.read(off:u64,out:&mut [u8])->Result<(),Fail> // bounds-checked in vk::poke/peek, sole callers of memcpy/bcopy
Img{dev,image,view,mem,w:u32,h:u32,fmt:Fmt,layout:Cell<Use>}  Img::new(dev:&Rc<Dev>,w,h,fmt)->Result<Img,Fail> // OPTIMAL DEVICE_LOCAL(fallback any) usage=SAMPLED|COLOR_ATTACHMENT|TRANSFER_SRC|TRANSFER_DST; checks sample+copy features, max_dim, w,h>0
enum Use{Undef,CopyDst,CopySrc,Sampled,Target} Copy; Use::sync()->(layout:u32,stage:u64,access:u64)
partial construction: build struct with zero handles first, fill in, so early `?` returns free what exists
## batch.rt
one open batch; ops record; only flush submits and waits (fence). No frames in flight (v1).
Batch::new(dev:&Rc<Dev>)->Result<Batch,Fail>
b.begin()->Result<CommandBuffer,Fail>        // idempotent; begins cmd buffer if not open; counts 1 op
b.stage(data:&[u8],align:u64)->Result<(Buffer,u64),Fail> // copy into host arena chunks(>=4MiB; usage TRANSFER_SRC|UNIFORM_BUFFER); returns buffer,offset; chunk list grows
b.set(layout:DescriptorSetLayout,n_tex:u32)->Result<DescriptorSet,Fail>
b.full(n_tex:u32,bytes:u64)->bool            // op limit 512, sets 512, samplers 4096, ubos 512, staged>256MiB
b.keep_img(&Rc<Img>) b.keep_pass(&Rc<PassIn>)  // hold until flushed
b.flush()->Result<(),Fail>                   // no-op if nothing open; end,submit2,wait,reset pools,drop keeps (imgs,passes,swizzled views),arena keeps<=64MiB
any vk failure in begin/flush => b.lost=true; later calls E_LOST
## gpu.rt
Gpu{batch,dev,sampler,readback:Option<HostBuf>}  methods take &mut self; field order=drop order; Tex(Rc<Img>) Pass(Rc<PassIn>) outlive Gpu safely
PassIn{dev,set_layout,pipe_layout,pipeline,n_tex,ubo_len,out:Fmt}
barrier(cb,&Img,to:Use): skip if same and to in{Sampled,CopySrc}; else ImageMemoryBarrier2 from old Use; from Undef discards
texture: new Img cleared to transparent black (CopyDst,vkCmdClearColorImage) so content always defined
upload: len==w*h*bytes else E_ARG; stage align 16; CmdCopyBufferToImage
pass: spirv::check both; n_tex<=min(16,max_tex); ubo_len<=max_ubo; set b0 UBO iff ubo_len>0; b1..=n COMBINED_IMAGE_SAMPLER stage FRAGMENT; push range FRAGMENT 0..32 always; dynamic viewport+scissor; tri list; no cull/blend/depth; 1 sample
run: checks: foreign Gpu handles(Rc::ptr_eq dev), dst.fmt==pass.out, src.len==n_tex, ubo.len==ubo_len, push.len in{0,32}(0=>zeros), dst not in src; then begin,barriers,set,begin_rendering(clear 0,store),draw(3,1,0,0),end
gpu.caps(f:Fmt)->Caps; texture needs sample+copy, render usage only if caps.render; pass needs caps(out).render else E_LIMIT
gpu.swizzle(t:&Tex,s:[Swz;4])->Result<Tex,Fail>: same image, other sampled view; s names channels of the format, so swizzles do not compose; upload/readback/target use the image unswizzled; aliasing dst/src detected by image
accessors: Tex::size()->(u32,u32) Tex::fmt()->Fmt
sampler: linear min/mag (nearest if the device cannot filter the format), nearest mip, clamp to edge, lod 0
readback: barrier CopySrc, copy to readback HostBuf, BufferMemoryBarrier2 to HOST_READ, flush, h.read
flush-before-record when b.full(..)
## tests
tests/NAME.rt = own bin crate linking gfx, `fn main()->u8` 0=pass; no device => print `SKIP reason`, 0
layout.rt sizes of every vk struct vs constants from vulkan_core.h LP64; gpu.rt e2e; words.rt spirv::check negative cases
foreign code needs stack: drivers(LLVM JIT) >> 100KiB default => link flag `--foreign-stack 4194304`
## axioms
each import's contract = axiom "safe at any args". True only for args vk.rt wrappers' callers form (live handles, valid CreateInfo, mapped ranges): kept by R5-R6 privacy + dev/batch/gpu checks, NOT proved. Also unproved: a handle is not used after destroy (Copy handles; Rc owners + batch keeps ensure it), shader block sizes/types match the pass, the driver itself.
## check
kit+prove.sh per /mnt/project-files/proof-speed/RECIPE.md: gfx iface contracts theorem typing code; tests alone+verdict AXIOMS="gfx::vk::*" CCFLAGS=-lvulkan FOREIGN_STACK=4194304
