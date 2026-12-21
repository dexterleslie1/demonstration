package com.future.demo.controller;

import com.future.demo.R;
import com.future.demo.entity.Dept;
import com.future.demo.service.DeptService;
import org.springframework.web.bind.annotation.*;

import javax.annotation.Resource;
import java.util.List;

@RestController
@RequestMapping("/api/v1/dept")
public class DeptController {

    @Resource
    DeptService deptService;

    /**
     * 查询所有部门列表
     *
     * @return
     */
    @GetMapping("list")
    public R list() {
        List<Dept> deptList = deptService.list();
        return R.success(deptList);
    }
    
    /**
     * 获取部门树形结构
     *
     * @return
     */
    @GetMapping("tree")
    public R getDeptTree() {
        List<Dept> deptTree = deptService.getDeptTree();
        return R.success(deptTree);
    }
    
    /**
     * 增加部门
     *
     * @param dept
     * @return
     */
    @PostMapping("add")
    public R addDept(@RequestBody Dept dept) {
        boolean result = deptService.addDept(dept);
        if (result) {
            return R.success("添加部门成功");
        } else {
            return R.error("添加部门失败");
        }
    }
    
    /**
     * 删除部门
     *
     * @param id
     * @return
     */
    @DeleteMapping("delete/{id}")
    public R deleteDept(@PathVariable Long id) {
        boolean result = deptService.deleteDept(id);
        if (result) {
            return R.success("删除部门成功");
        } else {
            return R.error("删除部门失败，该部门可能存在子部门");
        }
    }
    
    /**
     * 根据名称查询部门
     *
     * @param name
     * @return
     */
    @GetMapping("search")
    public R searchDeptByName(@RequestParam String name) {
        List<Dept> deptList = deptService.searchDeptByName(name);
        return R.success(deptList);
    }
}
