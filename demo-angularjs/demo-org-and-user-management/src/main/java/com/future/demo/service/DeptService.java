package com.future.demo.service;

import com.future.demo.entity.Dept;

import java.util.List;

public interface DeptService {
    /**
     * 查询所有部门列表
     *
     * @return
     */
    List<Dept> list();
    
    /**
     * 获取部门树形结构
     *
     * @return
     */
    List<Dept> getDeptTree();
    
    /**
     * 增加部门
     *
     * @param dept
     * @return
     */
    boolean addDept(Dept dept);
    
    /**
     * 删除部门
     *
     * @param id
     * @return
     */
    boolean deleteDept(Long id);
    
    /**
     * 根据名称查询部门
     *
     * @param name
     * @return
     */
    List<Dept> searchDeptByName(String name);
}
